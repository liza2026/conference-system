package com.guseva.conference_system.service;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.ApplicationStatus;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.ForbiddenException;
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
}
