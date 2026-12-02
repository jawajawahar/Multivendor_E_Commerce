package com.hashnate.marketplace.order.repository;

import com.hashnate.marketplace.common.enums.OrderStatus;
import com.hashnate.marketplace.order.entity.VendorSubOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VendorSubOrderRepository extends JpaRepository<VendorSubOrder, Long> {

    @EntityGraph(attributePaths = {"items"})
    Optional<VendorSubOrder> findBySubOrderNumber(String subOrderNumber);

    @EntityGraph(attributePaths = {"items"})
    Optional<VendorSubOrder> findWithItemsById(Long id);

    @EntityGraph(attributePaths = {"items"})
    Page<VendorSubOrder> findByVendorIdOrderByCreatedAtDesc(Long vendorId, Pageable pageable);

    @EntityGraph(attributePaths = {"items"})
    Page<VendorSubOrder> findByVendorIdAndStatusOrderByCreatedAtDesc(Long vendorId, OrderStatus status, Pageable pageable);

    List<VendorSubOrder> findByOrderId(Long orderId);

    /**
     * Check if a customer has a DELIVERED sub-order containing a specific product.
     * Used to gate review submission to verified buyers only.
     */
    @org.springframework.data.jpa.repository.Query("""
        SELECT COUNT(s) > 0
        FROM VendorSubOrder s
        JOIN s.order o
        JOIN s.items i
        WHERE o.customerId = :customerId
          AND i.productId = :productId
          AND s.status IN (com.hashnate.marketplace.common.enums.OrderStatus.DELIVERED, com.hashnate.marketplace.common.enums.OrderStatus.COMPLETED)
    """)
    boolean existsDeliveredPurchaseByCustomerAndProduct(
            @org.springframework.data.repository.query.Param("customerId") Long customerId,
            @org.springframework.data.repository.query.Param("productId") Long productId);
}
