package com.hashnate.marketplace.seetu.repository;

import com.hashnate.marketplace.seetu.entity.SeetuMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SeetuMemberRepository extends JpaRepository<SeetuMember, Long> {

    List<SeetuMember> findByGroupIdOrderByTokenNumberAsc(Long groupId);

    List<SeetuMember> findByGroupIdIn(Collection<Long> groupIds);

    List<SeetuMember> findByUserIdOrderByJoinedAtDesc(Long userId);

    Optional<SeetuMember> findByGroupIdAndUserId(Long groupId, Long userId);

    long countByGroupId(Long groupId);
}
