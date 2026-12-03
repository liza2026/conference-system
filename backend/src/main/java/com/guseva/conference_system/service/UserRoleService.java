package com.guseva.conference_system.service;

import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.DirectionUserRole;
import com.guseva.conference_system.repository.DirectionUserRoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/** Роли пользователя. Участником является каждый пользователь, остальные роли выдаются по направлениям */
@Service
@Transactional(readOnly = true)
public class UserRoleService {

    private final DirectionUserRoleRepository roles;

    public UserRoleService(DirectionUserRoleRepository roles) {
        this.roles = roles;
    }

    public Set<DirectionRole> rolesOf(Long userId) {
        Set<DirectionRole> result = EnumSet.noneOf(DirectionRole.class);
        roles.findByUserId(userId).forEach(r -> result.add(r.getRole()));
        return result;
    }

    /** Номера направлений, в которых пользователь имеет данную роль. */
    public Set<Short> directionsOf(Long userId, DirectionRole role) {
        return roles.findByUserIdAndRole(userId, role).stream()
                .map(DirectionUserRole::getDirection)
                .map(d -> d.getId())
                .collect(Collectors.toSet());
    }

    public boolean isOrganizerOf(Long userId, Short directionId) {
        return directionsOf(userId, DirectionRole.ORGANIZER).contains(directionId);
    }

    /** Все роли в виде строк для ответа API: PARTICIPANT, ORGANIZER, EXPERT. */
    public List<String> roleNames(Long userId) {
        Set<DirectionRole> directionRoles = rolesOf(userId);
        return java.util.stream.Stream.concat(
                java.util.stream.Stream.of("PARTICIPANT"),
                java.util.Arrays.stream(DirectionRole.values())
                        .filter(directionRoles::contains)
                        .map(Enum::name)
        ).toList();
    }
}
