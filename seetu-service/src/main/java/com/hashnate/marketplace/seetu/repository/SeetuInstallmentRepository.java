package com.hashnate.marketplace.seetu.repository;

import com.hashnate.marketplace.seetu.entity.InstallmentStatus;
import com.hashnate.marketplace.seetu.entity.SeetuInstallment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface SeetuInstallmentRepository extends JpaRepository<SeetuInstallment, Long> {

    List<SeetuInstallment> findByGroupIdOrderByMonthNumberAsc(Long groupId);

    List<SeetuInstallment> findByMemberIdInOrderByMonthNumberAsc(Collection<Long> memberIds);

    List<SeetuInstallment> findByMemberIdOrderByMonthNumberAsc(Long memberId);

    List<SeetuInstallment> findByStatusOrderBySubmittedAtAsc(InstallmentStatus status);

    boolean existsByGroupIdAndStatus(Long groupId, InstallmentStatus status);

    void deleteByMemberId(Long memberId);
}
