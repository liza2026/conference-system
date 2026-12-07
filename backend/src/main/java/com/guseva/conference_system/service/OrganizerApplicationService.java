package com.guseva.conference_system.service;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.guseva.conference_system.dto.ModerationDecision;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.ApplicationStatus;
import com.guseva.conference_system.entity.Direction;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.exception.ApplicationStateException;
import com.guseva.conference_system.exception.ForbiddenException;
import com.guseva.conference_system.exception.NotFoundException;
import com.guseva.conference_system.repository.ApplicationRepository;
import com.guseva.conference_system.repository.DirectionRepository;

/**
 * Работа организатора направления: просмотр заявок своих направлений и решения по ним
 * (утвердить, отклонить, отправить на доработку).
 */
@Service
@Transactional(readOnly = true)
public class OrganizerApplicationService {

    private final ApplicationRepository applications;
    private final DirectionRepository directions;
    private final UserRoleService roles;
    private final OffsetDateTime deadlineT1;

    public OrganizerApplicationService(
            ApplicationRepository applications,
            DirectionRepository directions,
            UserRoleService roles,
            @Value("${conference.deadline-t1}") OffsetDateTime deadlineT1) {
        this.applications = applications;
        this.directions = directions;
        this.roles = roles;
        this.deadlineT1 = deadlineT1;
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

    /**
     * Решение организатора. Отозванную заявку рассматривать нельзя.
     * После времени Т1 на доработку отправить уже нельзя (автор не успеет её исправить),
     * можно только утвердить или отклонить. Для отказа и доработки нужен комментарий.
     */
    @Transactional
    public Application moderate(Long organizerId, Long applicationId,
                                ModerationDecision decision, String comment) {
        Application application = get(organizerId, applicationId);

        if (application.getStatus() == ApplicationStatus.WITHDRAWN) {
            throw new ApplicationStateException("Заявка отозвана автором, рассматривать её нельзя");
        }
        if (decision == ModerationDecision.REVISION && OffsetDateTime.now().isAfter(deadlineT1)) {
            throw new ApplicationStateException(
                    "Приём заявок закончен (время Т1 прошло): теперь заявку можно только утвердить или отклонить");
        }
        if (decision != ModerationDecision.APPROVED && comment == null) {
            throw new ApplicationStateException(
                    "Укажите комментарий: автор должен знать, что не так");
        }

        application.moderate(ApplicationStatus.valueOf(decision.name()), comment, Instant.now());
        return application;
    }

    /** Удаление заявки. Удалять можно только отозванные: действующие и рассмотренные заявки остаются */
    @Transactional
    public void deleteWithdrawn(Long organizerId, Long applicationId) {
        Application application = get(organizerId, applicationId);

        if (application.getStatus() != ApplicationStatus.WITHDRAWN) {
            throw new ApplicationStateException("Удалить можно только отозванную заявку");
        }
        applications.delete(application);
    }
}
