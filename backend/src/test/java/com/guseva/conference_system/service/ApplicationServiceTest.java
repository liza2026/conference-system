package com.guseva.conference_system.service;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.ApplicationStatus;
import com.guseva.conference_system.entity.Author;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.ApplicationStateException;
import com.guseva.conference_system.exception.ForbiddenException;
import com.guseva.conference_system.exception.NotFoundException;
import com.guseva.conference_system.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import static com.guseva.conference_system.support.TestData.request;
import static com.guseva.conference_system.support.TestData.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Срок Т1 в будущем. После каждого теста изменения в БД откатываются.
@SpringBootTest(properties = "conference.deadline-t1=2099-12-31T23:59:59Z")
@Import(TestcontainersConfiguration.class)
@Transactional
class ApplicationServiceTest {

    @Autowired ApplicationService service;
    @Autowired UserRepository users;
    @Autowired EntityManager entityManager;

    private void reload() {
        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void submitSavesApplicationWithThesisAndSubmitterFromArgument() {
        User ivanov = user(users, "Иванов");
        User karpov = user(users, "Карпов");

        Application saved = service.submit(ivanov.getId(),
                request("Название работы", 2, ivanov.getId(), karpov.getId()));
        reload();

        Application found = service.get(ivanov.getId(), saved.getId());
        assertThat(found.getStatus()).isEqualTo(ApplicationStatus.SUBMITTED);
        assertThat(found.getSubmitter().getId()).isEqualTo(ivanov.getId());
        assertThat(found.getAuthors()).extracting(Author::getPosition).containsExactly((short) 1, (short) 2);
        assertThat(found.getThesis().getMethods()).isEqualTo("Методы");
    }

    @Test
    void submitterMustBeAmongAuthors() {
        User ivanov = user(users, "Иванов");
        User karpov = user(users, "Карпов");

        assertThatThrownBy(() -> service.submit(ivanov.getId(), request("Название", 2, karpov.getId())))
                .isInstanceOf(ApplicationStateException.class);
    }

    @Test
    void sameAuthorTwiceFails() {
        User ivanov = user(users, "Иванов");

        assertThatThrownBy(() -> service.submit(ivanov.getId(),
                request("Название", 2, ivanov.getId(), ivanov.getId())))
                .isInstanceOf(ApplicationStateException.class);
    }

    @Test
    void unknownDirectionFails() {
        User ivanov = user(users, "Иванов");

        assertThatThrownBy(() -> service.submit(ivanov.getId(), request("Название", 99, ivanov.getId())))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void updateChangesFieldsAndSetsStatusChanged() {
        User ivanov = user(users, "Иванов");
        Application saved = service.submit(ivanov.getId(), request("Старое", 2, ivanov.getId()));
        reload();

        service.update(ivanov.getId(), saved.getId(), request("Новое", 7, ivanov.getId()));
        reload();

        Application found = service.get(ivanov.getId(), saved.getId());
        assertThat(found.getTitle()).isEqualTo("Новое");
        assertThat(found.getDirection().getId()).isEqualTo((short) 7);
        assertThat(found.getStatus()).isEqualTo(ApplicationStatus.CHANGED);
    }

    @Test
    void updateTwoAuthorsToOneAndBack() {
        User ivanov = user(users, "Иванов");
        User karpov = user(users, "Карпов");
        Application saved = service.submit(ivanov.getId(),
                request("Название", 2, ivanov.getId(), karpov.getId()));
        reload();

        service.update(ivanov.getId(), saved.getId(), request("Название", 2, ivanov.getId()));
        reload();
        assertThat(service.get(ivanov.getId(), saved.getId()).getAuthors()).hasSize(1);

        service.update(ivanov.getId(), saved.getId(), request("Название", 2, ivanov.getId(), karpov.getId()));
        reload();
        assertThat(service.get(ivanov.getId(), saved.getId()).getAuthors())
                .extracting(a -> a.getUser().getLastName()).containsExactly("Иванов", "Карпов");
    }

    @Test
    void withdrawKeepsRecordAndSetsStatus() {
        User ivanov = user(users, "Иванов");
        Application saved = service.submit(ivanov.getId(), request("Название", 2, ivanov.getId()));
        reload();

        service.withdraw(ivanov.getId(), saved.getId());
        reload();

        assertThat(service.get(ivanov.getId(), saved.getId()).getStatus()).isEqualTo(ApplicationStatus.WITHDRAWN);
    }

    @Test
    void withdrawnCannotBeWithdrawnOrChanged() {
        User ivanov = user(users, "Иванов");
        Application saved = service.submit(ivanov.getId(), request("Название", 2, ivanov.getId()));
        service.withdraw(ivanov.getId(), saved.getId());
        reload();

        assertThatThrownBy(() -> service.withdraw(ivanov.getId(), saved.getId()))
                .isInstanceOf(ApplicationStateException.class);
        assertThatThrownBy(() -> service.update(ivanov.getId(), saved.getId(), request("Другое", 2, ivanov.getId())))
                .isInstanceOf(ApplicationStateException.class);
    }

    @Test
    void coAuthorCanViewButNotChangeOrWithdraw() {
        User ivanov = user(users, "Иванов");
        User karpov = user(users, "Карпов");
        Application saved = service.submit(ivanov.getId(),
                request("Название", 2, ivanov.getId(), karpov.getId()));
        reload();

        assertThat(service.get(karpov.getId(), saved.getId()).getTitle()).isEqualTo("Название");
        assertThatThrownBy(() -> service.withdraw(karpov.getId(), saved.getId()))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.update(karpov.getId(), saved.getId(),
                request("Другое", 2, karpov.getId(), ivanov.getId())))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void strangerCannotViewApplication() {
        User ivanov = user(users, "Иванов");
        User stranger = user(users, "Чужой");
        Application saved = service.submit(ivanov.getId(), request("Название", 2, ivanov.getId()));
        reload();

        assertThatThrownBy(() -> service.get(stranger.getId(), saved.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void listReturnsOnlyOwnApplicationsAndSupportsSearch() {
        User ivanov = user(users, "Иванов");
        User other = user(users, "Другой");
        service.submit(ivanov.getId(), request("Насос", 2, ivanov.getId()));
        service.submit(ivanov.getId(), request("Робот", 16, ivanov.getId()));
        service.submit(other.getId(), request("Чужая работа", 2, other.getId()));
        reload();

        assertThat(service.list(ivanov.getId(), ApplicationQuery.all())).hasSize(2);
        assertThat(service.list(ivanov.getId(), ApplicationQuery.of("РОБОТ", null, null)))
                .extracting(Application::getTitle).containsExactly("Робот");
    }

    @Test
    void unknownApplicationFails() {
        User ivanov = user(users, "Иванов");
        assertThatThrownBy(() -> service.get(ivanov.getId(), 999_999L)).isInstanceOf(NotFoundException.class);
    }
}
