package com.hashnate.marketplace.seetu.service.impl;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.OrderDto;
import com.hashnate.marketplace.common.dto.ProductDto;
import com.hashnate.marketplace.common.dto.VendorSubOrderDto;
import com.hashnate.marketplace.common.enums.ProductStatus;
import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.common.exception.UnauthorizedException;
import com.hashnate.marketplace.seetu.client.OrderClient;
import com.hashnate.marketplace.seetu.client.ProductCatalogClient;
import com.hashnate.marketplace.seetu.dto.SeetuDtos.*;
import com.hashnate.marketplace.seetu.entity.*;
import com.hashnate.marketplace.seetu.repository.SeetuDrawRepository;
import com.hashnate.marketplace.seetu.repository.SeetuGroupRepository;
import com.hashnate.marketplace.seetu.repository.SeetuInstallmentRepository;
import com.hashnate.marketplace.seetu.repository.SeetuMemberRepository;
import com.hashnate.marketplace.seetu.security.Caller;
import com.hashnate.marketplace.seetu.service.SeetuService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class SeetuServiceImpl implements SeetuService {

    /** Platform commission on the winner's order, as a percentage (same as storefront orders). */
    private static final BigDecimal REWARD_COMMISSION_PERCENT = new BigDecimal("10.00");
    /** Members get at least this long to pay month 1 after the group fills up. */
    private static final int MIN_DAYS_BEFORE_FIRST_DRAW = 7;

    private final SeetuGroupRepository groupRepository;
    private final SeetuMemberRepository memberRepository;
    private final SeetuInstallmentRepository installmentRepository;
    private final SeetuDrawRepository drawRepository;
    private final ProductCatalogClient productCatalogClient;
    private final OrderClient orderClient;
    private final SecureRandom random = new SecureRandom();

    // ---------------------------------------------------------------- Shoppers

    @Override
    @Transactional(readOnly = true)
    public List<GroupSummary> listOpenGroups() {
        List<SeetuGroup> groups = groupRepository.findByStatusInOrderByCreatedAtDesc(
                List.of(SeetuGroupStatus.ENROLLING, SeetuGroupStatus.ACTIVE, SeetuGroupStatus.COMPLETED));
        return summarize(groups, true);
    }

    @Override
    @Transactional(readOnly = true)
    public GroupDetail getGroup(Long groupId) {
        SeetuGroup group = findGroup(groupId);
        if (group.getStatus() == SeetuGroupStatus.CANCELLED) {
            throw new ResourceNotFoundException("Seetu group", groupId);
        }
        List<SeetuMember> members = memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId);
        Map<Long, SeetuMember> byId = members.stream().collect(Collectors.toMap(SeetuMember::getId, m -> m));
        List<PublicMember> publicMembers = members.stream()
                .filter(m -> m.getTokenRevealedAt() != null)
                .map(m -> new PublicMember(m.getTokenNumber(), displayName(m.getFullName()), m.getWonMonth()))
                .toList();
        List<DrawView> draws = drawRepository.findByGroupIdOrderByMonthNumberAsc(groupId).stream()
                .map(d -> toPublicDraw(d, byId.get(d.getWinnerMemberId())))
                .toList();
        return new GroupDetail(toPublicSummary(group, members), publicMembers, draws);
    }

    @Override
    @Transactional
    public MembershipView join(Long groupId, JoinRequest request, Caller caller) {
        SeetuGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu group", groupId));
        if (group.getStatus() != SeetuGroupStatus.ENROLLING) {
            throw new MarketplaceException("This seetu is no longer taking members", "SEETU_NOT_ENROLLING");
        }
        if (memberRepository.findByGroupIdAndUserId(groupId, caller.userId()).isPresent()) {
            throw new MarketplaceException("You have already joined this seetu", "SEETU_ALREADY_MEMBER");
        }

        List<SeetuMember> existing = memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId);
        if (existing.size() >= group.getTotalMembers()) {
            throw new MarketplaceException("All slots in this seetu are taken", "SEETU_FULL");
        }

        // The token is drawn here, under the group lock, so two members can never get the same one.
        // The member only sees it after their one-time wheel spin (see spin()).
        Set<Integer> taken = existing.stream().map(SeetuMember::getTokenNumber).collect(Collectors.toSet());
        List<Integer> free = new ArrayList<>();
        for (int t = 1; t <= group.getTotalMembers(); t++) {
            if (!taken.contains(t)) free.add(t);
        }
        int token = free.get(random.nextInt(free.size()));

        SeetuMember member = memberRepository.save(SeetuMember.builder()
                .groupId(groupId)
                .userId(caller.userId())
                .fullName(request.fullName().trim())
                .email(caller.email())
                .phone(request.phone().trim())
                .deliveryAddress(request.deliveryAddress().trim())
                .bankAccountNumber(request.bankAccountNumber().trim())
                .tokenNumber(token)
                .build());

        List<SeetuInstallment> installments = new ArrayList<>();
        for (int month = 1; month <= group.getTotalMembers(); month++) {
            installments.add(SeetuInstallment.builder()
                    .groupId(groupId)
                    .memberId(member.getId())
                    .monthNumber(month)
                    .amount(group.getMonthlyInstallment())
                    .build());
        }
        installmentRepository.saveAll(installments);

        if (existing.size() + 1 == group.getTotalMembers()) {
            activate(group);
        }

        return toMembership(group, memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId), member,
                installmentRepository.findByMemberIdOrderByMonthNumberAsc(member.getId()), null);
    }

    @Override
    @Transactional
    public SpinResult spin(Long groupId, Caller caller) {
        SeetuMember member = memberRepository.findByGroupIdAndUserId(groupId, caller.userId())
                .orElseThrow(() -> new MarketplaceException("Join this seetu before spinning", "SEETU_NOT_MEMBER"));
        if (member.getTokenRevealedAt() != null) {
            throw new MarketplaceException("You've already spun. Your seetu number is " + member.getTokenNumber(), "SEETU_ALREADY_SPUN");
        }
        member.setTokenRevealedAt(Instant.now());
        memberRepository.save(member);

        SeetuGroup group = findGroup(groupId);
        List<Integer> revealed = memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId).stream()
                .filter(m -> m.getTokenRevealedAt() != null)
                .map(SeetuMember::getTokenNumber)
                .toList();
        return new SpinResult(member.getTokenNumber(), group.getTotalMembers(), revealed);
    }

    @Override
    @Transactional
    public void leave(Long groupId, Caller caller) {
        SeetuGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu group", groupId));
        if (group.getStatus() != SeetuGroupStatus.ENROLLING) {
            throw new MarketplaceException("You can only leave a seetu before it starts", "SEETU_ALREADY_STARTED");
        }
        SeetuMember member = memberRepository.findByGroupIdAndUserId(groupId, caller.userId())
                .orElseThrow(() -> new MarketplaceException("You are not a member of this seetu", "SEETU_NOT_MEMBER"));
        installmentRepository.deleteByMemberId(member.getId());
        memberRepository.delete(member);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MembershipView> myMemberships(Caller caller) {
        List<SeetuMember> members = memberRepository.findByUserIdOrderByJoinedAtDesc(caller.userId());
        if (members.isEmpty()) return List.of();

        Set<Long> groupIds = members.stream().map(SeetuMember::getGroupId).collect(Collectors.toSet());
        Map<Long, SeetuGroup> groups = groupRepository.findAllById(groupIds).stream()
                .collect(Collectors.toMap(SeetuGroup::getId, g -> g));
        Map<Long, List<SeetuMember>> membersByGroup = memberRepository.findByGroupIdIn(groupIds).stream()
                .collect(Collectors.groupingBy(SeetuMember::getGroupId));
        Map<Long, List<SeetuInstallment>> installmentsByMember = installmentRepository
                .findByMemberIdInOrderByMonthNumberAsc(members.stream().map(SeetuMember::getId).toList()).stream()
                .collect(Collectors.groupingBy(SeetuInstallment::getMemberId));
        Map<Long, SeetuDraw> winningDraws = drawRepository.findByGroupIdIn(groupIds).stream()
                .collect(Collectors.toMap(SeetuDraw::getWinnerMemberId, d -> d));

        return members.stream()
                .filter(m -> groups.containsKey(m.getGroupId()))
                .filter(m -> groups.get(m.getGroupId()).getStatus() != SeetuGroupStatus.CANCELLED)
                .map(m -> {
                    SeetuGroup g = groups.get(m.getGroupId());
                    SeetuDraw draw = winningDraws.get(m.getId());
                    return toMembership(g, membersByGroup.getOrDefault(g.getId(), List.of()), m,
                            installmentsByMember.getOrDefault(m.getId(), List.of()),
                            draw == null ? null : toPrivateDraw(draw, m));
                })
                .toList();
    }

    private static final long MAX_SLIP_BYTES = 5 * 1024 * 1024L;
    private static final Set<String> ALLOWED_SLIP_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "application/pdf"
    );

    @Override
    @Transactional
    public InstallmentView payOnline(Long installmentId, Caller caller) {
        throw new MarketplaceException(
                "Please upload your bank transfer slip for admin verification before this installment is marked paid.",
                "BANK_SLIP_REQUIRED");
    }

    @Override
    @Transactional
    public InstallmentView submitBankSlip(Long installmentId, String bankName, String reference, LocalDate depositDate,
                                          String notes, MultipartFile slip, Caller caller) {
        SeetuInstallment installment = findInstallment(installmentId);
        SeetuMember member = memberRepository.findById(installment.getMemberId())
                .orElseThrow(() -> new ResourceNotFoundException("Seetu member", installment.getMemberId()));
        if (!member.getUserId().equals(caller.userId())) {
            throw new UnauthorizedException("This installment belongs to another member");
        }
        if (installment.getStatus() == InstallmentStatus.PAID) {
            throw new MarketplaceException("This installment is already paid", "SEETU_ALREADY_PAID");
        }
        if (installment.getStatus() == InstallmentStatus.PENDING_VERIFICATION) {
            throw new MarketplaceException(
                    "Your bank slip is already submitted and awaiting admin verification",
                    "SEETU_ALREADY_SUBMITTED");
        }

        SeetuGroup group = findGroup(installment.getGroupId());
        if (group.getStatus() == SeetuGroupStatus.ENROLLING) {
            throw new MarketplaceException("Payments open once every slot is filled", "SEETU_NOT_STARTED");
        }
        if (group.getStatus() == SeetuGroupStatus.CANCELLED) {
            throw new MarketplaceException("This seetu was cancelled", "SEETU_CANCELLED");
        }

        boolean earlierNotSubmitted = installmentRepository
                .findByMemberIdOrderByMonthNumberAsc(installment.getMemberId()).stream()
                .anyMatch(i -> i.getMonthNumber() < installment.getMonthNumber()
                        && i.getStatus() != InstallmentStatus.PAID
                        && i.getStatus() != InstallmentStatus.PENDING_VERIFICATION);
        if (earlierNotSubmitted) {
            throw new MarketplaceException("Pay the earlier months first", "SEETU_EARLIER_UNPAID");
        }

        if (bankName == null || bankName.isBlank()) {
            throw new MarketplaceException("Please specify the bank you paid through", "BANK_NAME_REQUIRED");
        }
        if (reference == null || reference.isBlank()) {
            throw new MarketplaceException("Please enter the bank slip or transaction reference number", "REFERENCE_REQUIRED");
        }
        if (slip == null || slip.isEmpty()) {
            throw new MarketplaceException("Please attach your bank payment slip image or PDF", "SLIP_REQUIRED");
        }
        if (slip.getSize() > MAX_SLIP_BYTES) {
            throw new MarketplaceException("Bank slip file must be 5 MB or smaller", "SLIP_TOO_LARGE");
        }

        String contentType = slip.getContentType() != null ? slip.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_SLIP_TYPES.contains(contentType)) {
            throw new MarketplaceException(
                    "Unsupported slip file type. Upload a JPG, PNG, WEBP, or PDF receipt.",
                    "INVALID_SLIP_TYPE");
        }

        byte[] bytes;
        try {
            bytes = slip.getBytes();
        } catch (IOException e) {
            throw new MarketplaceException("Could not read uploaded bank slip file", "SLIP_READ_FAILED");
        }

        String cleanFilename = slip.getOriginalFilename() != null
                ? slip.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]", "_")
                : ("slip-m" + installment.getMonthNumber());
        if (cleanFilename.length() > 250) {
            cleanFilename = cleanFilename.substring(cleanFilename.length() - 250);
        }

        installment.setStatus(InstallmentStatus.PENDING_VERIFICATION);
        installment.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        installment.setBankName(bankName.trim());
        installment.setPaymentReference(reference.trim());
        installment.setDepositDate(depositDate != null ? depositDate : LocalDate.now());
        installment.setPaymentNotes(notes != null && !notes.isBlank() ? notes.trim() : null);
        installment.setSlipFileName(cleanFilename);
        installment.setSlipContentType(contentType);
        installment.setSlipData(bytes);
        installment.setSubmittedAt(Instant.now());
        installment.setVerifiedAt(null);
        installment.setRejectionReason(null);

        return toInstallment(installmentRepository.save(installment));
    }

    @Override
    @Transactional(readOnly = true)
    public SlipPayload getInstallmentSlip(Long installmentId, Caller caller) {
        SeetuInstallment installment = findInstallment(installmentId);
        SeetuMember member = memberRepository.findById(installment.getMemberId())
                .orElseThrow(() -> new ResourceNotFoundException("Seetu member", installment.getMemberId()));
        if (!caller.isStaff() && !member.getUserId().equals(caller.userId())) {
            throw new UnauthorizedException("You are not authorized to view this payment slip");
        }
        if (installment.getSlipData() == null || installment.getSlipData().length == 0) {
            throw new ResourceNotFoundException("Payment slip", installmentId);
        }
        return new SlipPayload(installment.getSlipData(), installment.getSlipContentType(), installment.getSlipFileName());
    }

    // ---------------------------------------------------------------- Admins

    @Override
    @Transactional(readOnly = true)
    public List<GroupSummary> listAllGroups(Caller caller) {
        caller.requireStaff();
        return summarize(groupRepository.findAllByOrderByCreatedAtDesc(), false);
    }

    @Override
    @Transactional
    public GroupSummary createGroup(CreateGroupRequest request, Caller caller) {
        caller.requireStaff();

        ProductDto product;
        try {
            ApiResponse<ProductDto> response = productCatalogClient.getProduct(request.productId());
            product = response == null ? null : response.getData();
        } catch (Exception e) {
            log.warn("Product lookup failed for seetu group: {}", e.getMessage());
            throw new MarketplaceException("Couldn't load that product from the catalog. Check that the product service is running.", "PRODUCT_LOOKUP_FAILED");
        }
        if (product == null || product.getPrice() == null) {
            throw new ResourceNotFoundException("Product", request.productId());
        }
        if (product.getStatus() != ProductStatus.APPROVED) {
            throw new MarketplaceException("Only products that are live in the shop can be used for a seetu", "PRODUCT_NOT_LIVE");
        }

        int members = request.totalMembers();
        BigDecimal fairShare = product.getPrice().divide(BigDecimal.valueOf(members), 0, RoundingMode.CEILING);
        BigDecimal installment = request.monthlyInstallment() != null
                ? request.monthlyInstallment().setScale(2, RoundingMode.HALF_UP)
                : fairShare.setScale(2, RoundingMode.HALF_UP);
        if (installment.multiply(BigDecimal.valueOf(members)).compareTo(product.getPrice()) < 0) {
            throw new MarketplaceException(
                    "Monthly installment × members must cover the product price (at least " + fairShare + " a month)",
                    "SEETU_INSTALLMENT_TOO_LOW");
        }

        String image = product.getImageUrls() == null || product.getImageUrls().isEmpty() ? null : product.getImageUrls().get(0);
        SeetuGroup group = groupRepository.save(SeetuGroup.builder()
                .title(request.title().trim())
                .description(request.description() == null ? null : request.description().trim())
                .productId(product.getId())
                .vendorId(product.getVendorId())
                .productName(product.getName())
                .productSku(product.getSku())
                .productImageUrl(image)
                .productPrice(product.getPrice())
                .monthlyInstallment(installment)
                .totalMembers(members)
                .drawDayOfMonth(request.drawDayOfMonth())
                .createdByUserId(caller.userId())
                .build());
        return toSummary(group, List.of());
    }

    @Override
    @Transactional
    public GroupSummary cancelGroup(Long groupId, Caller caller) {
        caller.requireStaff();
        SeetuGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu group", groupId));
        if (group.getStatus() != SeetuGroupStatus.ENROLLING) {
            throw new MarketplaceException("Only a seetu that hasn't started can be cancelled", "SEETU_ALREADY_STARTED");
        }
        group.setStatus(SeetuGroupStatus.CANCELLED);
        return toSummary(groupRepository.save(group), memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminGroupDetail getAdminGroup(Long groupId, Caller caller) {
        caller.requireStaff();
        SeetuGroup group = findGroup(groupId);
        List<SeetuMember> members = memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId);
        Map<Long, List<SeetuInstallment>> installments = installmentRepository.findByGroupIdOrderByMonthNumberAsc(groupId).stream()
                .collect(Collectors.groupingBy(SeetuInstallment::getMemberId));
        Map<Long, SeetuMember> byId = members.stream().collect(Collectors.toMap(SeetuMember::getId, m -> m));
        return new AdminGroupDetail(
                toSummary(group, members),
                members.stream().map(m -> toAdminMember(m, installments.getOrDefault(m.getId(), List.of()))).toList(),
                drawRepository.findByGroupIdOrderByMonthNumberAsc(groupId).stream()
                        .map(d -> toPrivateDraw(d, byId.get(d.getWinnerMemberId())))
                        .toList());
    }

    @Override
    @Transactional
    public InstallmentView recordCash(Long installmentId, String reference, Caller caller) {
        caller.requireStaff();
        SeetuInstallment installment = findInstallment(installmentId);
        String ref = reference == null || reference.isBlank()
                ? "SEETU-CASH-" + installment.getGroupId() + "-M" + installment.getMonthNumber() + "-" + System.currentTimeMillis() % 1_000_000
                : reference.trim();
        return markPaid(installment, PaymentMethod.CASH, ref, caller.userId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PendingSlipView> listPendingVerifications(Caller caller) {
        caller.requireStaff();
        List<SeetuInstallment> pending = installmentRepository.findByStatusOrderBySubmittedAtAsc(InstallmentStatus.PENDING_VERIFICATION);
        if (pending.isEmpty()) return List.of();

        Set<Long> groupIds = pending.stream().map(SeetuInstallment::getGroupId).collect(Collectors.toSet());
        Set<Long> memberIds = pending.stream().map(SeetuInstallment::getMemberId).collect(Collectors.toSet());
        Map<Long, SeetuGroup> groups = groupRepository.findAllById(groupIds).stream()
                .collect(Collectors.toMap(SeetuGroup::getId, g -> g));
        Map<Long, SeetuMember> members = memberRepository.findAllById(memberIds).stream()
                .collect(Collectors.toMap(SeetuMember::getId, m -> m));

        return pending.stream().map(i -> {
            SeetuGroup g = groups.get(i.getGroupId());
            SeetuMember m = members.get(i.getMemberId());
            return new PendingSlipView(
                    i.getId(),
                    i.getGroupId(),
                    g != null ? g.getTitle() : ("Seetu #" + i.getGroupId()),
                    i.getMemberId(),
                    m != null ? m.getFullName() : "Member",
                    m != null ? m.getEmail() : null,
                    m != null ? m.getPhone() : null,
                    m != null ? m.getTokenNumber() : 0,
                    i.getMonthNumber(),
                    i.getAmount(),
                    i.getDueDate(),
                    i.getBankName(),
                    i.getPaymentReference(),
                    i.getDepositDate(),
                    i.getPaymentNotes(),
                    i.getSlipFileName(),
                    i.getSlipContentType(),
                    i.getSubmittedAt()
            );
        }).toList();
    }

    @Override
    @Transactional
    public InstallmentView approveInstallmentSlip(Long installmentId, Caller caller) {
        caller.requireStaff();
        SeetuInstallment installment = findInstallment(installmentId);
        if (installment.getStatus() != InstallmentStatus.PENDING_VERIFICATION) {
            throw new MarketplaceException(
                    "Only installments awaiting verification can be approved",
                    "SEETU_NOT_PENDING_VERIFICATION");
        }

        boolean earlierUnpaid = installmentRepository.findByMemberIdOrderByMonthNumberAsc(installment.getMemberId()).stream()
                .anyMatch(i -> i.getMonthNumber() < installment.getMonthNumber() && i.getStatus() != InstallmentStatus.PAID);
        if (earlierUnpaid) {
            throw new MarketplaceException("Approve earlier months first", "SEETU_EARLIER_UNPAID");
        }

        Instant now = Instant.now();
        installment.setStatus(InstallmentStatus.PAID);
        installment.setRecordedByUserId(caller.userId());
        installment.setVerifiedAt(now);
        installment.setPaidAt(now);
        installment.setRejectionReason(null);
        return toInstallment(installmentRepository.save(installment));
    }

    @Override
    @Transactional
    public InstallmentView rejectInstallmentSlip(Long installmentId, String reason, Caller caller) {
        caller.requireStaff();
        SeetuInstallment installment = findInstallment(installmentId);
        if (installment.getStatus() != InstallmentStatus.PENDING_VERIFICATION) {
            throw new MarketplaceException(
                    "Only installments awaiting verification can be rejected",
                    "SEETU_NOT_PENDING_VERIFICATION");
        }
        if (reason == null || reason.isBlank()) {
            throw new MarketplaceException("Rejection reason is required", "REJECTION_REASON_REQUIRED");
        }

        installment.setStatus(InstallmentStatus.REJECTED);
        installment.setRejectionReason(reason.trim());
        installment.setVerifiedAt(Instant.now());
        installment.setRecordedByUserId(caller.userId());
        return toInstallment(installmentRepository.save(installment));
    }

    @Override
    @Transactional
    public DrawResult runDraw(Long groupId, Caller caller) {
        caller.requireStaff();
        SeetuGroup group = groupRepository.findByIdForUpdate(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu group", groupId));
        if (group.getStatus() != SeetuGroupStatus.ACTIVE) {
            throw new MarketplaceException("Draws only run while the seetu is active", "SEETU_NOT_ACTIVE");
        }
        int month = group.getDrawsCompleted() + 1;

        List<SeetuMember> members = memberRepository.findByGroupIdOrderByTokenNumberAsc(groupId);
        Map<Long, List<SeetuInstallment>> installments = installmentRepository.findByGroupIdOrderByMonthNumberAsc(groupId).stream()
                .collect(Collectors.groupingBy(SeetuInstallment::getMemberId));

        // In the turn-by-lottery system, Token N receives their product in Month N.
        SeetuMember winner = members.stream()
                .filter(m -> m.getTokenNumber() == month)
                .findFirst()
                .orElseThrow(() -> new MarketplaceException("No member found with token number " + month + " for this turn", "SEETU_MEMBER_NOT_FOUND"));

        long paidCount = members.stream()
                .filter(m -> installments.getOrDefault(m.getId(), List.of()).stream()
                        .filter(i -> i.getMonthNumber() <= month)
                        .allMatch(i -> i.getStatus() == InstallmentStatus.PAID))
                .count();

        winner.setWonMonth(month);
        // A winner who never spun sees their number now, as the winning token.
        if (winner.getTokenRevealedAt() == null) {
            winner.setTokenRevealedAt(Instant.now());
        }
        memberRepository.save(winner);

        SeetuDraw draw = SeetuDraw.builder()
                .groupId(groupId)
                .monthNumber(month)
                .winnerMemberId(winner.getId())
                .winnerToken(winner.getTokenNumber())
                .eligibleCount((int) paidCount)
                .drawnByUserId(caller.userId())
                .orderStatus(RewardOrderStatus.FAILED)
                .build();
        placeRewardOrder(draw, group, winner);
        draw = drawRepository.save(draw);

        group.setDrawsCompleted(month);
        if (month >= group.getTotalMembers()) {
            group.setStatus(SeetuGroupStatus.COMPLETED);
        }
        groupRepository.save(group);

        return new DrawResult(
                toSummary(group, members),
                toPrivateDraw(draw, winner),
                toAdminMember(winner, installments.getOrDefault(winner.getId(), List.of())),
                members.stream().map(SeetuMember::getTokenNumber).toList());
    }

    @Override
    @Transactional
    public DrawView retryRewardOrder(Long drawId, Caller caller) {
        caller.requireStaff();
        SeetuDraw draw = drawRepository.findById(drawId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu draw", drawId));
        if (draw.getOrderStatus() == RewardOrderStatus.PLACED) {
            throw new MarketplaceException("The order for this draw was already placed", "SEETU_ORDER_ALREADY_PLACED");
        }
        SeetuGroup group = findGroup(draw.getGroupId());
        SeetuMember winner = memberRepository.findById(draw.getWinnerMemberId())
                .orElseThrow(() -> new ResourceNotFoundException("Seetu member", draw.getWinnerMemberId()));
        placeRewardOrder(draw, group, winner);
        return toPrivateDraw(drawRepository.save(draw), winner);
    }

    // ---------------------------------------------------------------- Internals

    private void activate(SeetuGroup group) {
        LocalDate today = LocalDate.now();
        LocalDate first = today.withDayOfMonth(group.getDrawDayOfMonth());
        while (first.isBefore(today.plusDays(MIN_DAYS_BEFORE_FIRST_DRAW))) {
            first = first.plusMonths(1);
        }
        group.setFirstDrawDate(first);
        group.setStatus(SeetuGroupStatus.ACTIVE);
        groupRepository.save(group);

        List<SeetuInstallment> all = installmentRepository.findByGroupIdOrderByMonthNumberAsc(group.getId());
        for (SeetuInstallment i : all) {
            i.setDueDate(group.drawDateForMonth(i.getMonthNumber()));
        }
        installmentRepository.saveAll(all);
    }

    private InstallmentView markPaid(SeetuInstallment installment, PaymentMethod method, String reference, Long userId) {
        if (installment.getStatus() == InstallmentStatus.PAID) {
            throw new MarketplaceException("This installment is already paid", "SEETU_ALREADY_PAID");
        }
        SeetuGroup group = findGroup(installment.getGroupId());
        if (group.getStatus() == SeetuGroupStatus.ENROLLING) {
            throw new MarketplaceException("Payments open once every slot is filled", "SEETU_NOT_STARTED");
        }
        if (group.getStatus() == SeetuGroupStatus.CANCELLED) {
            throw new MarketplaceException("This seetu was cancelled", "SEETU_CANCELLED");
        }
        // Months are paid in order so "paid up to month N" stays meaningful.
        boolean earlierUnpaid = installmentRepository.findByMemberIdOrderByMonthNumberAsc(installment.getMemberId()).stream()
                .anyMatch(i -> i.getMonthNumber() < installment.getMonthNumber() && i.getStatus() != InstallmentStatus.PAID);
        if (earlierUnpaid) {
            throw new MarketplaceException("Pay the earlier months first", "SEETU_EARLIER_UNPAID");
        }

        installment.setStatus(InstallmentStatus.PAID);
        installment.setPaymentMethod(method);
        installment.setPaymentReference(reference);
        installment.setRecordedByUserId(userId);
        installment.setPaidAt(Instant.now());
        return toInstallment(installmentRepository.save(installment));
    }

    /** Places the product order for the winner; failures are recorded on the draw so an admin can retry. */
    private void placeRewardOrder(SeetuDraw draw, SeetuGroup group, SeetuMember winner) {
        try {
            OrderClient.CheckoutRequest request = new OrderClient.CheckoutRequest(
                    winner.getUserId(),
                    winner.getEmail() == null ? "" : winner.getEmail(),
                    winner.getFullName(),
                    winner.getDeliveryAddress(),
                    winner.getDeliveryAddress(),
                    List.of(new OrderClient.CheckoutItem(
                            group.getProductId(),
                            group.getProductName() + " (Seetu #" + group.getId() + ", month " + draw.getMonthNumber() + ")",
                            group.getProductSku(),
                            group.getVendorId(),
                            1,
                            group.getProductPrice(),
                            REWARD_COMMISSION_PERCENT)));
            ApiResponse<OrderDto> response = orderClient.checkout(request);
            OrderDto order = response == null ? null : response.getData();
            if (order == null) {
                throw new IllegalStateException("Order service returned no order");
            }
            // The order exists from here on, so a retry must never place a second one.
            draw.setOrderStatus(RewardOrderStatus.PLACED);
            draw.setOrderId(order.getId());
            draw.setOrderNumber(order.getOrderNumber());
            draw.setOrderError(null);
            // Members have already paid, so the seller can ship straight away.
            if (order.getVendorSubOrders() != null) {
                for (VendorSubOrderDto sub : order.getVendorSubOrders()) {
                    try {
                        orderClient.updateSubOrderStatus(sub.getId(), "CONFIRMED");
                    } catch (Exception e) {
                        log.warn("Seetu reward order {} placed but sub-order {} not confirmed: {}",
                                order.getOrderNumber(), sub.getId(), e.getMessage());
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Seetu reward order failed for group {} month {}: {}", group.getId(), draw.getMonthNumber(), e.getMessage());
            String message = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            draw.setOrderStatus(RewardOrderStatus.FAILED);
            draw.setOrderError(message.length() > 500 ? message.substring(0, 500) : message);
        }
    }

    private SeetuGroup findGroup(Long groupId) {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu group", groupId));
    }

    private SeetuInstallment findInstallment(Long installmentId) {
        return installmentRepository.findById(installmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Seetu installment", installmentId));
    }

    private List<GroupSummary> summarize(List<SeetuGroup> groups, boolean forPublic) {
        if (groups.isEmpty()) return List.of();
        Map<Long, List<SeetuMember>> membersByGroup = memberRepository
                .findByGroupIdIn(groups.stream().map(SeetuGroup::getId).toList()).stream()
                .collect(Collectors.groupingBy(SeetuMember::getGroupId));
        return groups.stream()
                .map(g -> {
                    List<SeetuMember> members = membersByGroup.getOrDefault(g.getId(), List.of());
                    return forPublic ? toPublicSummary(g, members) : toSummary(g, members);
                })
                .toList();
    }

    /** Admin view: every token, including ones whose owner hasn't spun yet. */
    private GroupSummary toSummary(SeetuGroup g, List<SeetuMember> members) {
        return buildSummary(g, members, members);
    }

    /** Shopper view: a token only shows as taken once its owner has spun for it. */
    private GroupSummary toPublicSummary(SeetuGroup g, List<SeetuMember> members) {
        return buildSummary(g, members, members.stream().filter(m -> m.getTokenRevealedAt() != null).toList());
    }

    private GroupSummary buildSummary(SeetuGroup g, List<SeetuMember> members, List<SeetuMember> tokenHolders) {
        LocalDate next = g.getStatus() == SeetuGroupStatus.ACTIVE ? g.drawDateForMonth(g.getDrawsCompleted() + 1) : null;
        return new GroupSummary(
                g.getId(), g.getTitle(), g.getDescription(), g.getProductId(), g.getVendorId(),
                g.getProductName(), g.getProductImageUrl(), g.getProductPrice(), g.getMonthlyInstallment(),
                g.getTotalMembers(), members.size(), g.getDrawDayOfMonth(), g.getStatus(),
                g.getFirstDrawDate(), next, g.getDrawsCompleted(),
                tokenHolders.stream().map(SeetuMember::getTokenNumber).sorted().toList(),
                g.getCreatedAt());
    }

    private static BigDecimal sum(List<SeetuInstallment> installments, InstallmentStatus status) {
        return installments.stream().filter(i -> i.getStatus() == status)
                .map(SeetuInstallment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static BigDecimal sumRemaining(List<SeetuInstallment> installments) {
        return installments.stream().filter(i -> i.getStatus() != InstallmentStatus.PAID)
                .map(SeetuInstallment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private InstallmentView toInstallment(SeetuInstallment i) {
        boolean overdue = (i.getStatus() == InstallmentStatus.PENDING || i.getStatus() == InstallmentStatus.REJECTED)
                && i.getDueDate() != null && i.getDueDate().isBefore(LocalDate.now());
        boolean hasSlip = i.getSlipFileName() != null && !i.getSlipFileName().isBlank();
        return new InstallmentView(
                i.getId(), i.getMonthNumber(), i.getAmount(), i.getDueDate(), i.getStatus(),
                i.getPaymentMethod(), i.getPaymentReference(), i.getBankName(), i.getDepositDate(),
                i.getPaymentNotes(), hasSlip, i.getSlipFileName(), i.getSlipContentType(),
                i.getSubmittedAt(), i.getVerifiedAt(), i.getRejectionReason(), i.getPaidAt(), overdue);
    }

    private MembershipView toMembership(SeetuGroup g, List<SeetuMember> groupMembers, SeetuMember m,
                                        List<SeetuInstallment> installments, DrawView winningDraw) {
        boolean spun = m.getTokenRevealedAt() != null;
        return new MembershipView(
                toPublicSummary(g, groupMembers),
                m.getId(), spun ? m.getTokenNumber() : null, spun, m.getWonMonth(), winningDraw,
                installments.stream().map(this::toInstallment).toList(),
                sum(installments, InstallmentStatus.PAID), sumRemaining(installments),
                g.getStatus() == SeetuGroupStatus.ENROLLING);
    }

    private AdminMember toAdminMember(SeetuMember m, List<SeetuInstallment> installments) {
        boolean behind = installments.stream().anyMatch(i ->
                (i.getStatus() == InstallmentStatus.PENDING || i.getStatus() == InstallmentStatus.REJECTED)
                        && i.getDueDate() != null && i.getDueDate().isBefore(LocalDate.now()));
        BigDecimal paid = sum(installments, InstallmentStatus.PAID);
        BigDecimal remaining = sumRemaining(installments);
        return new AdminMember(m.getId(), m.getUserId(), m.getFullName(), m.getEmail(), m.getPhone(),
                m.getDeliveryAddress(), m.getBankAccountNumber(), m.getTokenNumber(), m.getTokenRevealedAt() != null,
                m.getJoinedAt(), m.getWonMonth(), installments.stream().map(this::toInstallment).toList(),
                paid.add(remaining), paid, remaining, behind);
    }

    private DrawView toPublicDraw(SeetuDraw d, SeetuMember winner) {
        return new DrawView(d.getId(), d.getMonthNumber(), d.getWinnerToken(),
                winner == null ? "Member" : displayName(winner.getFullName()),
                d.getEligibleCount(), d.getDrawnAt(), d.getOrderStatus(), null, null);
    }

    private DrawView toPrivateDraw(SeetuDraw d, SeetuMember winner) {
        return new DrawView(d.getId(), d.getMonthNumber(), d.getWinnerToken(),
                winner == null ? "Member" : winner.getFullName(),
                d.getEligibleCount(), d.getDrawnAt(), d.getOrderStatus(), d.getOrderNumber(), d.getOrderError());
    }

    /** "Kamal Perera" → "Kamal P." so the public member list doesn't expose full names. */
    static String displayName(String fullName) {
        if (fullName == null || fullName.isBlank()) return "Member";
        String[] parts = fullName.trim().split("\\s+");
        return parts.length == 1 ? parts[0] : parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
    }
}
