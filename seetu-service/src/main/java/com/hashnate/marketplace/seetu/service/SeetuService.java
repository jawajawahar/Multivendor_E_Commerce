package com.hashnate.marketplace.seetu.service;

import com.hashnate.marketplace.seetu.dto.SeetuDtos.*;
import com.hashnate.marketplace.seetu.security.Caller;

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

    // Admins
    List<GroupSummary> listAllGroups(Caller caller);
    GroupSummary createGroup(CreateGroupRequest request, Caller caller);
    GroupSummary cancelGroup(Long groupId, Caller caller);
    AdminGroupDetail getAdminGroup(Long groupId, Caller caller);
    InstallmentView recordCash(Long installmentId, String reference, Caller caller);
    DrawResult runDraw(Long groupId, Caller caller);
    DrawView retryRewardOrder(Long drawId, Caller caller);
}
