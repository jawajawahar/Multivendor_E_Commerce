package com.hashnate.marketplace.seetu.repository;

import com.hashnate.marketplace.seetu.entity.SeetuDraw;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface SeetuDrawRepository extends JpaRepository<SeetuDraw, Long> {

    List<SeetuDraw> findByGroupIdOrderByMonthNumberAsc(Long groupId);

    List<SeetuDraw> findByGroupIdIn(Collection<Long> groupIds);
}
