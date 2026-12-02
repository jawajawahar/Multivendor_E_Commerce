package com.hashnate.marketplace.user.repository;

import com.hashnate.marketplace.user.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Query Optimization: Uses EntityGraph to fetch roles in a single JOIN query,
     * avoiding Hibernate N+1 select penalty during authentication.
     */
    @EntityGraph(attributePaths = {"roles"})
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("SELECT u.vendorId FROM User u WHERE u.id = :userId")
    Optional<Long> findVendorIdByUserId(@Param("userId") Long userId);

    @EntityGraph(attributePaths = {"roles"})
    @Query("SELECT DISTINCT u FROM User u JOIN u.roles r WHERE r = com.hashnate.marketplace.common.enums.UserRole.ROLE_CUSTOMER ORDER BY u.createdAt DESC")
    java.util.List<User> findAllCustomers();

    @EntityGraph(attributePaths = {"roles"})
    @Query("SELECT DISTINCT u FROM User u JOIN u.roles r WHERE r IN (com.hashnate.marketplace.common.enums.UserRole.ROLE_ADMIN, com.hashnate.marketplace.common.enums.UserRole.ROLE_FINANCE, com.hashnate.marketplace.common.enums.UserRole.ROLE_SUPPORT_OPS) ORDER BY u.createdAt DESC")
    java.util.List<User> findAllStaff();

    @EntityGraph(attributePaths = {"roles"})
    @Query("SELECT DISTINCT u FROM User u ORDER BY u.createdAt DESC")
    java.util.List<User> findAllWithRoles();
}
