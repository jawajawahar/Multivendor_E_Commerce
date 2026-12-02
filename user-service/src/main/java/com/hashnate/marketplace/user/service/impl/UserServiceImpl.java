package com.hashnate.marketplace.user.service.impl;

import com.hashnate.marketplace.common.dto.AuthRequest;
import com.hashnate.marketplace.common.dto.AuthResponse;
import com.hashnate.marketplace.common.dto.UserDto;
import com.hashnate.marketplace.common.enums.UserRole;
import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.common.exception.UnauthorizedException;
import com.hashnate.marketplace.common.security.JwtUtils;
import com.hashnate.marketplace.user.entity.User;
import com.hashnate.marketplace.user.repository.UserRepository;
import com.hashnate.marketplace.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Override
    @Transactional
    public UserDto register(String email, String password, String fullName, String phone, Set<UserRole> roles, Long vendorId) {
        if (userRepository.existsByEmail(email)) {
            throw new MarketplaceException("Email is already registered: " + email, "EMAIL_EXISTS");
        }

        Set<UserRole> assignedRoles = (roles == null || roles.isEmpty())
                ? Collections.singleton(UserRole.ROLE_CUSTOMER)
                : roles;

        User user = User.builder()
                .email(email.toLowerCase().trim())
                .passwordHash(passwordEncoder.encode(password))
                .fullName(fullName)
                .phoneNumber(phone)
                .active(true)
                .roles(assignedRoles)
                .vendorId(vendorId)
                .build();

        User saved = userRepository.save(user);
        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByEmail(request.getEmail().toLowerCase().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password credentials");
        }

        if (!user.isActive()) {
            throw new UnauthorizedException("User account is deactivated");
        }

        Set<String> roleStrings = user.getRoles().stream()
                .map(Enum::name)
                .collect(Collectors.toSet());

        String token = jwtUtils.generateToken(user.getId(), user.getEmail(), roleStrings, user.getVendorId());

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresIn(86400L)
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roles(user.getRoles())
                .vendorId(user.getVendorId())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUserById(Long userId) {
        return userRepository.findById(userId)
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUserByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase().trim())
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("User", email));
    }

    @Override
    @Transactional
    public void assignVendorId(Long userId, Long vendorId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        user.setVendorId(vendorId);
        userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.List<UserDto> getAllCustomers() {
        return userRepository.findAllCustomers().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.List<UserDto> getAllStaff() {
        return userRepository.findAllStaff().stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.List<UserDto> getAllUsers() {
        return userRepository.findAllWithRoles().stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    @Transactional
    public UserDto updateStatus(Long userId, boolean active) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        user.setActive(active);
        User saved = userRepository.save(user);
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public UserDto updateRole(Long userId, UserRole role) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        user.getRoles().clear();
        user.getRoles().add(role);
        User saved = userRepository.save(user);
        return mapToDto(saved);
    }

    private UserDto mapToDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .active(user.isActive())
                .roles(user.getRoles())
                .vendorId(user.getVendorId())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
