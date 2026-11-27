package com.hashnate.marketplace.seetu.repository;

import com.hashnate.marketplace.seetu.entity.SeetuGroup;
import com.hashnate.marketplace.seetu.entity.SeetuGroupStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SeetuGroupRepository extends JpaRepository<SeetuGroup, Long> {

    List<SeetuGroup> findByStatusInOrderByCreatedAtDesc(Collection<SeetuGroupStatus> statuses);

    List<SeetuGroup> findAllByOrderByCreatedAtDesc();

    /** Row lock so two joins can't take the same token and two draws can't run for the same month. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM SeetuGroup g WHERE g.id = :id")
    Optional<SeetuGroup> findByIdForUpdate(@Param("id") Long id);
}
