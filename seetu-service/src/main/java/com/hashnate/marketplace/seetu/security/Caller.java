package com.hashnate.marketplace.seetu.security;

import com.hashnate.marketplace.common.exception.UnauthorizedException;

import java.util.Arrays;
import java.util.Set;

/**
 * The signed-in user, read from the X-User-* headers the API gateway sets after validating the JWT.
 */
public record Caller(Long userId, String email, Set<String> roles) {

    private static final Set<String> STAFF_ROLES = Set.of("ROLE_ADMIN", "ROLE_FINANCE", "ROLE_SUPPORT_OPS");

    public static Caller from(String userIdHeader, String emailHeader, String rolesHeader) {
        if (userIdHeader == null || userIdHeader.isBlank()) {
            throw new UnauthorizedException("Sign in to use seetu");
        }
        Long userId;
        try {
            userId = Long.parseLong(userIdHeader.trim());
        } catch (NumberFormatException e) {
            throw new UnauthorizedException("Sign in to use seetu");
        }
        Set<String> roles = rolesHeader == null || rolesHeader.isBlank()
                ? Set.of()
                : Set.copyOf(Arrays.stream(rolesHeader.split(",")).map(String::trim).filter(r -> !r.isEmpty()).toList());
        return new Caller(userId, emailHeader, roles);
    }

    public boolean isStaff() {
        return roles.stream().anyMatch(STAFF_ROLES::contains);
    }

    public Caller requireStaff() {
        if (!isStaff()) {
            throw new UnauthorizedException("Only admins can manage seetu groups");
        }
        return this;
    }
}
