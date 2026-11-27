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

/** Shopper-facing seetu endpoints. Browsing groups is public; everything else needs a signed-in user. */
@RestController
@RequestMapping("/api/v1/seetu")
@RequiredArgsConstructor
public class SeetuController {

    private final SeetuService seetuService;

    @GetMapping("/groups")
    public ResponseEntity<ApiResponse<List<GroupSummary>>> listGroups() {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.listOpenGroups()));
    }

    @GetMapping("/groups/{id}")
    public ResponseEntity<ApiResponse<GroupDetail>> getGroup(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.getGroup(id)));
    }

    @PostMapping("/groups/{id}/join")
    public ResponseEntity<ApiResponse<MembershipView>> join(
            @PathVariable("id") Long id,
            @Valid @RequestBody JoinRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        MembershipView joined = seetuService.join(id, request, Caller.from(userId, email, roles));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(joined, "You're in! Spin the wheel to get your seetu number"));
    }

    /** One-time spin that reveals the member's seetu number. */
    @PostMapping("/groups/{id}/spin")
    public ResponseEntity<ApiResponse<SpinResult>> spin(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        SpinResult result = seetuService.spin(id, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(result, "Your seetu number is " + result.tokenNumber()));
    }

    @DeleteMapping("/groups/{id}/membership")
    public ResponseEntity<ApiResponse<Void>> leave(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        seetuService.leave(id, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(null, "You've left this seetu"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<List<MembershipView>>> myMemberships(
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        return ResponseEntity.ok(ApiResponse.ok(seetuService.myMemberships(Caller.from(userId, email, roles))));
    }

    @PostMapping("/installments/{id}/pay")
    public ResponseEntity<ApiResponse<InstallmentView>> pay(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        InstallmentView paid = seetuService.payOnline(id, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(paid, "Month " + paid.monthNumber() + " paid"));
    }
}
