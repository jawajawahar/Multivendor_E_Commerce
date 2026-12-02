package com.hashnate.marketplace.seetu.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.seetu.dto.SeetuDtos.*;
import com.hashnate.marketplace.seetu.security.Caller;
import com.hashnate.marketplace.seetu.service.SeetuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Admin seetu endpoints. Kept under /admin so they never match the public GET /groups rule in the gateway. */
@RestController
@RequestMapping("/api/v1/seetu/admin")
@RequiredArgsConstructor
public class SeetuAdminController {

    private final SeetuService seetuService;

    @GetMapping("/groups")
    public ResponseEntity<ApiResponse<List<GroupSummary>>> listGroups(
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.listAllGroups(Caller.from(userId, email, roles))));
    }

    @PostMapping("/groups")
    public ResponseEntity<ApiResponse<GroupSummary>> createGroup(
            @Valid @RequestBody CreateGroupRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        GroupSummary created = seetuService.createGroup(request, Caller.from(userId, email, roles));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Seetu group created"));
    }

    @GetMapping("/groups/{id}")
    public ResponseEntity<ApiResponse<AdminGroupDetail>> getGroup(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.getAdminGroup(id, Caller.from(userId, email, roles))));
    }

    @PostMapping("/groups/{id}/cancel")
    public ResponseEntity<ApiResponse<GroupSummary>> cancelGroup(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.cancelGroup(id, Caller.from(userId, email, roles)), "Seetu cancelled"));
    }

    @PostMapping("/groups/{id}/draw")
    public ResponseEntity<ApiResponse<DrawResult>> runDraw(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        DrawResult result = seetuService.runDraw(id, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(result,
                "Token " + result.draw().winnerToken() + " won month " + result.draw().monthNumber()));
    }

    @PostMapping("/installments/{id}/record-cash")
    public ResponseEntity<ApiResponse<InstallmentView>> recordCash(
            @PathVariable("id") Long id,
            @RequestBody(required = false) RecordCashRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        InstallmentView paid = seetuService.recordCash(id, request == null ? null : request.reference(), Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(paid, "Cash payment recorded"));
    }

    @GetMapping("/installments/pending-verification")
    public ResponseEntity<ApiResponse<List<PendingSlipView>>> pendingVerifications(
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.listPendingVerifications(Caller.from(userId, email, roles))));
    }

    @PostMapping("/installments/{id}/approve")
    public ResponseEntity<ApiResponse<InstallmentView>> approveSlip(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        InstallmentView approved = seetuService.approveInstallmentSlip(id, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(approved, "Bank slip approved and Month " + approved.monthNumber() + " marked as paid"));
    }

    @PostMapping("/installments/{id}/reject")
    public ResponseEntity<ApiResponse<InstallmentView>> rejectSlip(
            @PathVariable("id") Long id,
            @Valid @RequestBody RejectSlipRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        InstallmentView rejected = seetuService.rejectInstallmentSlip(id, request.reason(), Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(rejected, "Payment slip rejected"));
    }

    @PostMapping("/draws/{id}/retry-order")
    public ResponseEntity<ApiResponse<DrawView>> retryOrder(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.retryRewardOrder(id, Caller.from(userId, email, roles))));
    }
}
