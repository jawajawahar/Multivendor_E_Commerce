package com.hashnate.marketplace.user.service;

import com.hashnate.marketplace.common.dto.AuthRequest;
import com.hashnate.marketplace.common.dto.AuthResponse;
import com.hashnate.marketplace.common.dto.UserDto;
import com.hashnate.marketplace.common.enums.UserRole;

import java.util.Set;

public interface UserService {
    UserDto register(String email, String password, String fullName, String phone, Set<UserRole> roles, Long vendorId);
    AuthResponse login(AuthRequest request);
    UserDto getUserById(Long userId);
    UserDto getUserByEmail(String email);
    void assignVendorId(Long userId, Long vendorId);
    java.util.List<UserDto> getAllCustomers();
    java.util.List<UserDto> getAllStaff();
    java.util.List<UserDto> getAllUsers();
    UserDto updateStatus(Long userId, boolean active);
    UserDto updateRole(Long userId, UserRole role);
}
