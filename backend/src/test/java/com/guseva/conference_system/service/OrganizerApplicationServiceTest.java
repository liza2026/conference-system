package com.guseva.conference_system.service;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.dto.ModerationDecision;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.ApplicationStatus;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.ApplicationStateException;
import com.guseva.conference_system.exception.ForbiddenException;
import com.guseva.conference_system.exception.NotFoundException;
import com.guseva.conference_system.repository.DirectionRepository;
import com.guseva.conference_system.repository.DirectionUserRoleRepository;
import com.guseva.conference_system.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import static com.guseva.conference_system.support.TestData.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(properties = "conference.deadline-t1=2099-12-31T23:59:59Z")
@Import(TestcontainersConfiguration.class)
@Transactional
class OrganizerApplicationServiceTest {

    @Autowired OrganizerApplicationService organizerService;
    @Autowired ApplicationService applicationService;
    @Autowired UserRepository users;
    @Autowired DirectionRepository directions;
    @Autowired DirectionUserRoleRepository roles;
    @Autowired EntityManager entityManager;

    @Test
    void organizerSeesSubmittedChangedAndWithdrawnOfOwnDirectionsOnly() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);

        User author = user(users, "Автор");
        Application submitted = applicationService.submit(author.getId(), request("Подана", 2, author.getId()));
        Application changed = applicationService.submit(author.getId(), request("Изменена", 2, author.getId()));
        Application withdrawn = applicationService.submit(author.getId(), request("Отозвана", 2, author.getId()));
        applicationService.submit(author.getId(), request("Другое направление", 7, author.getId()));
        entityManager.flush();
        entityManager.clear();

        applicationService.update(
                author.getId(),
                changed.getId(),
                request("Изменена после редактирования", 2, author.getId())
        );
        applicationService.withdraw(author.getId(), withdrawn.getId());
        entityManager.flush();
        entityManager.clear();

        assertThat(organizerService.list(organizer.getId(), null, ApplicationQuery.all()))
                .extracting(Application::getStatus)
                .containsExactlyInAnyOrder(ApplicationStatus.SUBMITTED, ApplicationStatus.CHANGED,
                        ApplicationStatus.WITHDRAWN);
        assertThat(submitted.getId()).isNotNull();
    }

    @Test
    void userWithoutOrganizerRoleSeesNothing() {
        User plain = user(users, "Участник");
        assertThat(organizerService.list(plain.getId(), null, ApplicationQuery.all())).isEmpty();
    }

    @Test
    void filteringByForeignDirectionIsForbidden() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);

        assertThatThrownBy(() -> organizerService.list(organizer.getId(), (short) 7, ApplicationQuery.all()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void organizerCannotOpenApplicationOfForeignDirection() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);
        User author = user(users, "Автор");
        Application foreign = applicationService.submit(author.getId(), request("Чужое", 7, author.getId()));
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.get(organizer.getId(), foreign.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void expertRoleAloneDoesNotGiveOrganizerAccess() {
        User expert = user(users, "Эксперт");
        grant(roles, directions, expert, 2, DirectionRole.EXPERT);
        User author = user(users, "Автор");
        applicationService.submit(author.getId(), request("Работа", 2, author.getId()));
        entityManager.flush();
        entityManager.clear();

        assertThat(organizerService.list(expert.getId(), null, ApplicationQuery.all())).isEmpty();
    }

    @Test
    void organizerCanBeParticipantToo() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);

        Application own = applicationService.submit(organizer.getId(),
                request("Моя работа", 7, organizer.getId()));
        entityManager.flush();
        entityManager.clear();

        assertThat(applicationService.get(organizer.getId(), own.getId()).getTitle()).isEqualTo("Моя работа");
    }

    // Вспомогательные методы для решений и удаления

    private User organizerOfDirection2() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);
        return organizer;
    }

    /** Подать заявку по направлению 2 и сбросить контекст, чтобы дальше читать данные заново из БД. */
    private Application submitted(User author, String title) {
        Application application = applicationService.submit(author.getId(), request(title, 2, author.getId()));
        entityManager.flush();
        entityManager.clear();
        return application;
    }

    private Application current(User organizer, Application application) {
        entityManager.flush();
        entityManager.clear();
        return organizerService.get(organizer.getId(), application.getId());
    }

    // Решения организатора

    @Test
    void organizerApprovesWithoutComment() {
        User organizer = organizerOfDirection2();
        Application application = submitted(user(users, "Автор"), "Работа");

        organizerService.moderate(organizer.getId(), application.getId(), ModerationDecision.APPROVED, null);

        Application found = current(organizer, application);
        assertThat(found.getStatus()).isEqualTo(ApplicationStatus.APPROVED);
        assertThat(found.getOrganizerComment()).isNull();
    }

    @Test
    void revisionReturnsApplicationToAuthorWhoFixesItAndItBecomesChanged() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        Application application = submitted(author, "Работа");

        organizerService.moderate(organizer.getId(), application.getId(),
                ModerationDecision.REVISION, "Уточните цель");
        Application afterRevision = current(organizer, application);
        assertThat(afterRevision.getStatus()).isEqualTo(ApplicationStatus.REVISION);
        assertThat(afterRevision.getOrganizerComment()).isEqualTo("Уточните цель");

        applicationService.update(author.getId(), application.getId(),
                request("Исправленная работа", 2, author.getId()));

        assertThat(current(organizer, application).getStatus()).isEqualTo(ApplicationStatus.CHANGED);
    }

    @Test
    void revisionAndRejectionRequireComment() {
        User organizer = organizerOfDirection2();
        Application application = submitted(user(users, "Автор"), "Работа");

        assertThatThrownBy(() -> organizerService.moderate(
                organizer.getId(), application.getId(), ModerationDecision.REVISION, null))
                .isInstanceOf(ApplicationStateException.class);
        assertThatThrownBy(() -> organizerService.moderate(
                organizer.getId(), application.getId(), ModerationDecision.REJECTED, null))
                .isInstanceOf(ApplicationStateException.class);

        assertThat(current(organizer, application).getStatus()).isEqualTo(ApplicationStatus.SUBMITTED);
    }

    @Test
    void afterApprovalOrRejectionAuthorCannotEdit() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        Application application = submitted(author, "Работа");

        organizerService.moderate(organizer.getId(), application.getId(), ModerationDecision.APPROVED, null);
        assertThatThrownBy(() -> applicationService.update(
                author.getId(), application.getId(), request("Правка после утверждения", 2, author.getId())))
                .isInstanceOf(ApplicationStateException.class);

        organizerService.moderate(organizer.getId(), application.getId(),
                ModerationDecision.REJECTED, "Не по теме");
        assertThatThrownBy(() -> applicationService.update(
                author.getId(), application.getId(), request("Правка после отказа", 2, author.getId())))
                .isInstanceOf(ApplicationStateException.class);
    }

    @Test
    void organizerCanChangeDecision() {
        User organizer = organizerOfDirection2();
        Application application = submitted(user(users, "Автор"), "Работа");

        organizerService.moderate(organizer.getId(), application.getId(), ModerationDecision.APPROVED, null);
        organizerService.moderate(organizer.getId(), application.getId(),
                ModerationDecision.REJECTED, "Нашли ошибку в методах");

        Application found = current(organizer, application);
        assertThat(found.getStatus()).isEqualTo(ApplicationStatus.REJECTED);
        assertThat(found.getOrganizerComment()).isEqualTo("Нашли ошибку в методах");
    }

    @Test
    void withdrawnApplicationCannotBeModerated() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        Application application = submitted(author, "Работа");
        applicationService.withdraw(author.getId(), application.getId());
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.moderate(
                organizer.getId(), application.getId(), ModerationDecision.APPROVED, null))
                .isInstanceOf(ApplicationStateException.class);
    }

    @Test
    void organizerCannotModerateApplicationOfForeignDirection() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        Application foreign = applicationService.submit(author.getId(), request("Чужое", 7, author.getId()));
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.moderate(
                organizer.getId(), foreign.getId(), ModerationDecision.APPROVED, null))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void userWithoutOrganizerRoleCannotModerate() {
        User plain = user(users, "Участник");
        Application application = submitted(user(users, "Автор"), "Работа");

        assertThatThrownBy(() -> organizerService.moderate(
                plain.getId(), application.getId(), ModerationDecision.APPROVED, null))
                .isInstanceOf(ForbiddenException.class);
    }

    // Удаление отозванных заявок

    @Test
    void organizerDeletesWithdrawnApplicationButUsersRemain() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        User coauthor = user(users, "Соавтор");
        Application application = applicationService.submit(author.getId(),
                request("Работа", 2, author.getId(), coauthor.getId()));
        applicationService.withdraw(author.getId(), application.getId());
        entityManager.flush();
        entityManager.clear();

        organizerService.deleteWithdrawn(organizer.getId(), application.getId());
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.get(organizer.getId(), application.getId()))
                .isInstanceOf(NotFoundException.class);
        assertThat(users.findById(author.getId())).isPresent();
        assertThat(users.findById(coauthor.getId())).isPresent();
    }

    @Test
    void activeApplicationCannotBeDeleted() {
        User organizer = organizerOfDirection2();
        Application application = submitted(user(users, "Автор"), "Работа");

        assertThatThrownBy(() -> organizerService.deleteWithdrawn(organizer.getId(), application.getId()))
                .isInstanceOf(ApplicationStateException.class);

        organizerService.moderate(organizer.getId(), application.getId(), ModerationDecision.APPROVED, null);
        assertThatThrownBy(() -> organizerService.deleteWithdrawn(organizer.getId(), application.getId()))
                .isInstanceOf(ApplicationStateException.class);

        assertThat(current(organizer, application).getStatus()).isEqualTo(ApplicationStatus.APPROVED);
    }

    @Test
    void organizerCannotDeleteWithdrawnApplicationOfForeignDirection() {
        User organizer = organizerOfDirection2();
        User author = user(users, "Автор");
        Application foreign = applicationService.submit(author.getId(), request("Чужое", 7, author.getId()));
        applicationService.withdraw(author.getId(), foreign.getId());
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.deleteWithdrawn(organizer.getId(), foreign.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void userWithoutOrganizerRoleCannotDelete() {
        User plain = user(users, "Участник");
        User author = user(users, "Автор");
        Application application = submitted(author, "Работа");
        applicationService.withdraw(author.getId(), application.getId());
        entityManager.flush();
        entityManager.clear();

        assertThatThrownBy(() -> organizerService.deleteWithdrawn(plain.getId(), application.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void deletingUnknownApplicationIsNotFound() {
        User organizer = organizerOfDirection2();

        assertThatThrownBy(() -> organizerService.deleteWithdrawn(organizer.getId(), 999_999L))
                .isInstanceOf(NotFoundException.class);
    }
}
