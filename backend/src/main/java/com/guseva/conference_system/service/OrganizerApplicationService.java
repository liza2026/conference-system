package com.guseva.conference_system.service;

import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.Direction;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.exception.ForbiddenException;
import com.guseva.conference_system.exception.NotFoundException;
import com.guseva.conference_system.repository.ApplicationRepository;
import com.guseva.conference_system.repository.DirectionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/**
 * Работа организатора направления: пока только просмотр заявок своих направлений
 * (поданных, изменённых и отозванных).
 */
@Service
@Transactional(readOnly = true)
public class OrganizerApplicationService {

    private final ApplicationRepository applications;
    private final DirectionRepository directions;
    private final UserRoleService roles;

    public OrganizerApplicationService(
            ApplicationRepository applications,
            DirectionRepository directions,
            UserRoleService roles) {
        this.applications = applications;
        this.directions = directions;
        this.roles = roles;
    }

    public List<Direction> myDirections(Long organizerId) {
        Set<Short> ids = roles.directionsOf(organizerId, DirectionRole.ORGANIZER);
        return directions.findAllById(ids).stream()
                .sorted(java.util.Comparator.comparing(Direction::getId))
                .toList();
    }

    public List<Application> list(Long organizerId, Short directionId, ApplicationQuery query) {
        Set<Short> organized = roles.directionsOf(organizerId, DirectionRole.ORGANIZER);

        if (directionId != null) {
            if (!organized.contains(directionId)) {
                throw new ForbiddenException("Вы не организатор направления " + directionId);
            }
            organized = Set.of(directionId);
        }
        if (organized.isEmpty()) {
            return List.of();
        }
        return query.apply(applications.findByDirectionIds(organized));
    }

    public Application get(Long organizerId, Long applicationId) {
        Application application = applications.findById(applicationId)
                .orElseThrow(() -> new NotFoundException("Заявка " + applicationId + " не найдена"));

        if (!roles.isOrganizerOf(organizerId, application.getDirection().getId())) {
            throw new ForbiddenException("Заявка относится к направлению, которым вы не руководите");
        }
        return application;
    }
}
