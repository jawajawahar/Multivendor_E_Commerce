package com.hashnate.marketplace.seetu.service;

import com.hashnate.marketplace.seetu.dto.SeetuDtos.*;
import com.hashnate.marketplace.seetu.security.Caller;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

public interface SeetuService {

    // Shoppers
    List<GroupSummary> listOpenGroups();
    GroupDetail getGroup(Long groupId);
    MembershipView join(Long groupId, JoinRequest request, Caller caller);
    SpinResult spin(Long groupId, Caller caller);
    void leave(Long groupId, Caller caller);
    List<MembershipView> myMemberships(Caller caller);
    InstallmentView payOnline(Long installmentId, Caller caller);
    InstallmentView submitBankSlip(Long installmentId, String bankName, String reference, LocalDate depositDate,
                                   String notes, MultipartFile slip, Caller caller);
    SlipPayload getInstallmentSlip(Long installmentId, Caller caller);

    // Admins
    List<GroupSummary> listAllGroups(Caller caller);
    GroupSummary createGroup(CreateGroupRequest request, Caller caller);
    GroupSummary cancelGroup(Long groupId, Caller caller);
    AdminGroupDetail getAdminGroup(Long groupId, Caller caller);
    InstallmentView recordCash(Long installmentId, String reference, Caller caller);
    List<PendingSlipView> listPendingVerifications(Caller caller);
    InstallmentView approveInstallmentSlip(Long installmentId, Caller caller);
    InstallmentView rejectInstallmentSlip(Long installmentId, String reason, Caller caller);
    DrawResult runDraw(Long groupId, Caller caller);
    DrawView retryRewardOrder(Long drawId, Caller caller);
}
