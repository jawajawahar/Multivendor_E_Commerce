package com.hashnate.marketplace.seetu.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.seetu.dto.SeetuDtos.*;
import com.hashnate.marketplace.seetu.security.Caller;
import com.hashnate.marketplace.seetu.service.SeetuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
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

    @PostMapping(value = "/installments/{id}/submit-slip", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<InstallmentView>> submitSlip(
            @PathVariable("id") Long id,
            @RequestParam("bankName") String bankName,
            @RequestParam("reference") String reference,
            @RequestParam(value = "depositDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate depositDate,
            @RequestParam(value = "notes", required = false) String notes,
            @RequestParam("slip") MultipartFile slip,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        InstallmentView submitted = seetuService.submitBankSlip(
                id, bankName, reference, depositDate, notes, slip, Caller.from(userId, email, roles));
        return ResponseEntity.ok(ApiResponse.ok(
                submitted, "Bank slip submitted for Month " + submitted.monthNumber() + ". Waiting for admin verification."));
    }

    @GetMapping("/installments/{id}/slip")
    public ResponseEntity<byte[]> viewSlip(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Email", required = false) String email,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        SlipPayload payload = seetuService.getInstallmentSlip(id, Caller.from(userId, email, roles));
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        try {
            if (payload.contentType() != null && !payload.contentType().isBlank()) {
                mediaType = MediaType.parseMediaType(payload.contentType());
            }
        } catch (Exception ignored) {}
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDisposition(ContentDisposition.inline()
                .filename(payload.fileName() != null ? payload.fileName() : ("slip-" + id))
                .build());
        return new ResponseEntity<>(payload.data(), headers, HttpStatus.OK);
    }
}
