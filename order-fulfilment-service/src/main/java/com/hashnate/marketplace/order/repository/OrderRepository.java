package com.hashnate.marketplace.order.repository;

import com.hashnate.marketplace.common.enums.OrderStatus;
import com.hashnate.marketplace.order.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Items load lazily: fetching both List collections at once throws MultipleBagFetchException.
    @EntityGraph(attributePaths = {"vendorSubOrders"})
    Optional<Order> findByOrderNumber(String orderNumber);

    // Items load lazily: fetching both List collections at once throws MultipleBagFetchException.
    @EntityGraph(attributePaths = {"vendorSubOrders"})
    Optional<Order> findWithDetailsById(Long id);

    Page<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);

    Page<Order> findByOverallStatus(OrderStatus status, Pageable pageable);

    @org.springframework.data.jpa.repository.Query("""
        SELECT o.customerId, COUNT(o), COALESCE(SUM(o.grandTotal), 0), MAX(o.createdAt), MAX(o.shippingAddress)
        FROM Order o
        WHERE o.overallStatus != com.hashnate.marketplace.common.enums.OrderStatus.CANCELLED
        GROUP BY o.customerId
    """)
    java.util.List<Object[]> findCustomerOrderAggregates();
}
