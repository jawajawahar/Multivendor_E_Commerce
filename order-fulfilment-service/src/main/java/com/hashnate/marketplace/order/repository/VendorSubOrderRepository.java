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
}
