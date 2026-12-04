package com.guseva.conference_system.service;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import jakarta.persistence.EntityManager;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.guseva.conference_system.dto.ApplicationRequest;
import com.guseva.conference_system.dto.AuthorRequest;
import com.guseva.conference_system.dto.ThesisRequest;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.Direction;
import com.guseva.conference_system.entity.Thesis;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.ApplicationStateException;
import com.guseva.conference_system.exception.DeadlinePassedException;
import com.guseva.conference_system.exception.ForbiddenException;
import com.guseva.conference_system.exception.NotFoundException;
import com.guseva.conference_system.repository.ApplicationRepository;
import com.guseva.conference_system.repository.DirectionRepository;
import com.guseva.conference_system.repository.UserRepository;

/**
 * Сервис участника: подача, просмотр, изменение и отзыв своих заявок.
 * Подающий заявку всегда берётся из токена (userId), а не из тела запроса.
 */
@Service
@Transactional
public class ApplicationService {

    private final ApplicationRepository applications;
    private final DirectionRepository directions;
    private final UserRepository users;
    private final UserRoleService roles;
    private final EntityManager entityManager;
    private final OffsetDateTime deadlineT1;

    public ApplicationService(
            ApplicationRepository applications,
            DirectionRepository directions,
            UserRepository users,
            UserRoleService roles,
            EntityManager entityManager,
            @Value("${conference.deadline-t1}") OffsetDateTime deadlineT1) {

        this.applications = applications;
        this.directions = directions;
        this.users = users;
        this.roles = roles;
        this.entityManager = entityManager;
        this.deadlineT1 = deadlineT1;
    }

    /** Подать новую заявку. */
    public Application submit(Long userId, ApplicationRequest request) {
        checkDeadline();

        Direction direction = findDirection(request.directionId());
        User submitter = findUser(userId);
        List<User> authors = resolveAuthors(userId, request.authors());

        Application application = new Application(
                request.title(), direction, submitter, toThesis(request.thesis()), now());
        authors.forEach(application::addAuthor);

        return applications.save(application);
    }

    /** Изменить заявку (только подающий, до времени Т1). */
    public Application update(Long userId, Long id, ApplicationRequest request) {
        checkDeadline();

        Application application = findActive(id);
        checkSubmitter(application, userId);

        if (!application.isEditableByAuthor()) {
            throw new ApplicationStateException(
                    "Заявка уже рассмотрена организатором, изменить её нельзя");
        }

        List<User> authors = resolveAuthors(userId, request.authors());
        Direction direction = findDirection(request.directionId());
        Thesis thesis = toThesis(request.thesis());

        // Ничего не изменилось: статус и дата обновления остаются прежними
        boolean sameAuthors = application.hasSameAuthors(authors.stream().map(User::getId).toList());
        if (sameAuthors && application.hasSameContent(request.title(), direction, thesis)) {
            return application;
        }

        application.change(request.title(), direction, thesis, now());
        if (!sameAuthors) {
            syncAuthors(application, authors);
        }
        return application;
    }

    /** Отозвать заявку: запись не удаляется, меняется только статус. */
    public Application withdraw(Long userId, Long id) {
        checkDeadline();

        Application application = findActive(id);
        checkSubmitter(application, userId);
        application.withdraw(now());
        return application;
    }

    /** Заявку видят её участники и организатор её направления. */
    @Transactional(readOnly = true)
    public Application get(Long userId, Long id) {
        Application application = applications.findById(id)
                .orElseThrow(() -> new NotFoundException("Заявка " + id + " не найдена"));

        boolean allowed = application.isOwnedBy(userId)
                || roles.isOrganizerOf(userId, application.getDirection().getId());
        if (!allowed) {
            throw new ForbiddenException("Нет доступа к заявке " + id);
        }
        return application;
    }

    /** Список заявок текущего пользователя с поиском и сортировкой. */
    @Transactional(readOnly = true)
    public List<Application> list(Long userId, ApplicationQuery query) {
        return query.apply(applications.findOwnedBy(userId));
    }

    // Вспомогательные методы

    private Instant now() {
        return Instant.now();
    }

    private void checkDeadline() {
        if (OffsetDateTime.now().isAfter(deadlineT1)) {
            throw new DeadlinePassedException();
        }
    }

    private Application findActive(Long id) {
        Application application = applications.findById(id)
                .orElseThrow(() -> new NotFoundException("Заявка " + id + " не найдена"));

        if (!application.isActive()) {
            throw new ApplicationStateException("Заявка " + id + " уже отозвана");
        }
        return application;
    }

    private void checkSubmitter(Application application, Long userId) {
        if (!application.isSubmittedBy(userId)) {
            throw new ForbiddenException("Изменять и отзывать заявку может только подавший её пользователь");
        }
    }

    private Thesis toThesis(ThesisRequest t) {
        return new Thesis(t.novelty(), t.goals(), t.methods(), t.results(), t.sourcesReview());
    }

    private User findUser(Long id) {
        return users.findById(id)
                .orElseThrow(() -> new NotFoundException("Пользователь " + id + " не найден"));
    }

    private Direction findDirection(Short id) {
        return directions.findById(id)
                .orElseThrow(() -> new NotFoundException("Направление " + id + " не найдено"));
    }

    /** Авторы по порядку из запроса. Подающий обязан быть среди авторов, повторов быть не должно. */
    private List<User> resolveAuthors(Long submitterId, List<AuthorRequest> items) {
        List<User> result = new ArrayList<>();
        Set<Long> ids = new HashSet<>();

        for (AuthorRequest item : items) {
            if (!ids.add(item.userId())) {
                throw new ApplicationStateException(
                        "Один пользователь не может быть указан автором несколько раз");
            }
            result.add(findUser(item.userId()));
        }

        if (!ids.contains(submitterId)) {
            throw new ApplicationStateException("Подающий заявку должен быть указан среди авторов");
        }
        return result;
    }

    /** Заменить список авторов: сначала удаляем старых и сбрасываем в БД, затем добавляем новых. */
    private void syncAuthors(Application application, List<User> authors) {
        while (!application.getAuthors().isEmpty()) {
            application.removeLastAuthor();
        }
        entityManager.flush();
        authors.forEach(application::addAuthor);
    }
}
