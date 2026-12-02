package com.hashnate.marketplace.seetu.dto;

import com.hashnate.marketplace.seetu.entity.InstallmentStatus;
import com.hashnate.marketplace.seetu.entity.PaymentMethod;
import com.hashnate.marketplace.seetu.entity.RewardOrderStatus;
import com.hashnate.marketplace.seetu.entity.SeetuGroupStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Request and response shapes for the seetu API. */
public final class SeetuDtos {

    private SeetuDtos() {}

    // ---- Requests ----

    public record CreateGroupRequest(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 2000) String description,
            @NotNull Long productId,
            @NotNull @Min(2) @Max(36) Integer totalMembers,
            /** Optional; defaults to the product price split evenly across members, rounded up. */
            @DecimalMin("1.00") BigDecimal monthlyInstallment,
            @NotNull @Min(1) @Max(28) Integer drawDayOfMonth
    ) {}

    public record JoinRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 500) String deliveryAddress,
            @NotBlank @Size(max = 40) String bankAccountNumber
    ) {}

    public record SpinResult(int tokenNumber, int totalMembers, List<Integer> revealedTokens) {}

    public record RecordCashRequest(@Size(max = 80) String reference) {}

    public record RejectSlipRequest(@NotBlank @Size(max = 500) String reason) {}

    public record SlipPayload(byte[] data, String contentType, String fileName) {}

    // ---- Responses ----

    public record GroupSummary(
            Long id,
            String title,
            String description,
            Long productId,
            Long vendorId,
            String productName,
            String productImageUrl,
            BigDecimal productPrice,
            BigDecimal monthlyInstallment,
            int totalMembers,
            int enrolledCount,
            int drawDayOfMonth,
            SeetuGroupStatus status,
            LocalDate firstDrawDate,
            LocalDate nextDrawDate,
            int drawsCompleted,
            List<Integer> takenTokens,
            Instant createdAt
    ) {}

    public record PublicMember(int tokenNumber, String displayName, Integer wonMonth) {}

    public record DrawView(
            Long id,
            int monthNumber,
            int winnerToken,
            String winnerName,
            int eligibleCount,
            Instant drawnAt,
            RewardOrderStatus orderStatus,
            String orderNumber,
            String orderError
    ) {}

    public record GroupDetail(GroupSummary group, List<PublicMember> members, List<DrawView> draws) {}

    public record InstallmentView(
            Long id,
            int monthNumber,
            BigDecimal amount,
            LocalDate dueDate,
            InstallmentStatus status,
            PaymentMethod paymentMethod,
            String paymentReference,
            String bankName,
            LocalDate depositDate,
            String paymentNotes,
            boolean hasSlip,
            String slipFileName,
            String slipContentType,
            Instant submittedAt,
            Instant verifiedAt,
            String rejectionReason,
            Instant paidAt,
            boolean overdue
    ) {}

    public record PendingSlipView(
            Long installmentId,
            Long groupId,
            String groupTitle,
            Long memberId,
            String memberName,
            String memberEmail,
            String memberPhone,
            int tokenNumber,
            int monthNumber,
            BigDecimal amount,
            LocalDate dueDate,
            String bankName,
            String paymentReference,
            LocalDate depositDate,
            String paymentNotes,
            String slipFileName,
            String slipContentType,
            Instant submittedAt
    ) {}

    public record MembershipView(
            GroupSummary group,
            Long memberId,
            /** Null until the member has spun the wheel. */
            Integer tokenNumber,
            boolean spun,
            Integer wonMonth,
            DrawView winningDraw,
            List<InstallmentView> installments,
            BigDecimal amountPaid,
            BigDecimal amountRemaining,
            boolean canLeave
    ) {}

    public record AdminMember(
            Long memberId,
            Long userId,
            String fullName,
            String email,
            String phone,
            String deliveryAddress,
            String bankAccountNumber,
            int tokenNumber,
            boolean spun,
            Instant joinedAt,
            Integer wonMonth,
            List<InstallmentView> installments,
            BigDecimal totalDue,
            BigDecimal amountPaid,
            BigDecimal amountRemaining,
            boolean behindOnPayments
    ) {}

    public record AdminGroupDetail(GroupSummary group, List<AdminMember> members, List<DrawView> draws) {}

    public record DrawResult(GroupSummary group, DrawView draw, AdminMember winner, List<Integer> eligibleTokens) {}
}
