package com.guseva.conference_system.repository;

import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.DirectionUserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DirectionUserRoleRepository extends JpaRepository<DirectionUserRole, Long> {

    List<DirectionUserRole> findByUserId(Long userId);

    List<DirectionUserRole> findByUserIdAndRole(Long userId, DirectionRole role);
}
