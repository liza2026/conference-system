package com.guseva.conference_system.service;

import java.time.Instant;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.dto.ModerationDecision;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.ApplicationStatus;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.Thesis;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.ApplicationStateException;
import com.guseva.conference_system.repository.ApplicationRepository;
import com.guseva.conference_system.repository.DirectionRepository;
import com.guseva.conference_system.repository.DirectionUserRoleRepository;
import com.guseva.conference_system.repository.UserRepository;

import static com.guseva.conference_system.support.TestData.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Решения организатора после времени Т1 (приём заявок закончен). */
@SpringBootTest(properties = "conference.deadline-t1=2000-01-01T00:00:00Z")
@Import(TestcontainersConfiguration.class)
@Transactional
class OrganizerModerationDeadlineTest {

    @Autowired OrganizerApplicationService organizerService;
    @Autowired ApplicationRepository applications;
    @Autowired UserRepository users;
    @Autowired DirectionRepository directions;
    @Autowired DirectionUserRoleRepository roles;
    @Autowired EntityManager entityManager;

    /** После Т1 подать заявку через сервис нельзя, поэтому создаём её напрямую. */
    private Application existingApplication(User author) {
        Application application = new Application(
                "Работа",
                directions.findById((short) 2).orElseThrow(),
                author,
                new Thesis("н", "ц", "м", "р", "о"),
                Instant.now());
        application.addAuthor(author);
        applications.save(application);
        entityManager.flush();
        entityManager.clear();
        return application;
    }

    private User organizer() {
        User organizer = user(users, "Организатор");
        grant(roles, directions, organizer, 2, DirectionRole.ORGANIZER);
        return organizer;
    }

    @Test
    void afterT1OrganizerCannotSendToRevision() {
        User organizer = organizer();
        Application application = existingApplication(user(users, "Автор"));

        assertThatThrownBy(() -> organizerService.moderate(
                organizer.getId(), application.getId(), ModerationDecision.REVISION, "Нужны правки"))
                .isInstanceOf(ApplicationStateException.class)
                .hasMessageContaining("Т1");

        entityManager.flush();
        entityManager.clear();
        assertThat(organizerService.get(organizer.getId(), application.getId()).getStatus())
                .isEqualTo(ApplicationStatus.SUBMITTED);
    }

    @Test
    void afterT1OrganizerCanStillApprove() {
        User organizer = organizer();
        Application application = existingApplication(user(users, "Автор"));

        organizerService.moderate(organizer.getId(), application.getId(), ModerationDecision.APPROVED, null);

        entityManager.flush();
        entityManager.clear();
        assertThat(organizerService.get(organizer.getId(), application.getId()).getStatus())
                .isEqualTo(ApplicationStatus.APPROVED);
    }

    @Test
    void afterT1OrganizerCanStillReject() {
        User organizer = organizer();
        Application application = existingApplication(user(users, "Автор"));

        organizerService.moderate(organizer.getId(), application.getId(),
                ModerationDecision.REJECTED, "Не по теме направления");

        entityManager.flush();
        entityManager.clear();
        Application found = organizerService.get(organizer.getId(), application.getId());
        assertThat(found.getStatus()).isEqualTo(ApplicationStatus.REJECTED);
        assertThat(found.getOrganizerComment()).isEqualTo("Не по теме направления");
    }
}