package com.hashnate.marketplace.user.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.AuthRequest;
import com.hashnate.marketplace.common.dto.AuthResponse;
import com.hashnate.marketplace.common.dto.UserDto;
import com.hashnate.marketplace.common.enums.UserRole;
import com.hashnate.marketplace.user.service.UserService;
import jakarta.validation.Valid;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @Data
    public static class RegistrationRequest {
        private String email;
        private String password;
        private String fullName;
        private String phoneNumber;
        private Set<UserRole> roles;
        private Long vendorId;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserDto>> register(@Valid @RequestBody RegistrationRequest request) {
        UserDto registered = userService.register(
                request.getEmail(),
                request.getPassword(),
                request.getFullName(),
                request.getPhoneNumber(),
                request.getRoles(),
                request.getVendorId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(registered, "User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody AuthRequest request) {
        AuthResponse authResponse = userService.login(request);
        return ResponseEntity.ok(ApiResponse.ok(authResponse, "Login successful"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> getUserById(@PathVariable("id") Long id) {
        UserDto user = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @GetMapping("/by-email")
    public ResponseEntity<ApiResponse<UserDto>> getUserByEmail(@RequestParam("email") String email) {
        UserDto user = userService.getUserByEmail(email);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @PutMapping("/{id}/assign-vendor/{vendorId}")
    public ResponseEntity<ApiResponse<Void>> assignVendor(
            @PathVariable("id") Long userId,
            @PathVariable("vendorId") Long vendorId) {
        userService.assignVendorId(userId, vendorId);
        return ResponseEntity.ok(ApiResponse.ok(null, "Vendor ID assigned successfully"));
    }
}
