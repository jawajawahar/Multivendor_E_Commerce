package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private String email;
    private String fullName;
    private String phoneNumber;
    private boolean active;
    private Set<UserRole> roles;
    private Long vendorId;
    private java.time.Instant createdAt;
}
