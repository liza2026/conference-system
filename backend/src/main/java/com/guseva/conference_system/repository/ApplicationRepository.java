package com.guseva.conference_system.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.guseva.conference_system.entity.Application;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    /** Заявки, которые пользователь подал или в которых он указан автором */
    @Query("""
            select distinct a from Application a
            left join a.authors au
            where a.submitter.id = :userId or au.user.id = :userId
            """)
    List<Application> findOwnedBy(@Param("userId") Long userId);

    @Query("select a from Application a where a.direction.id in :directionIds")
    List<Application> findByDirectionIds(@Param("directionIds") Collection<Short> directionIds);
}
