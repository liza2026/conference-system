package com.guseva.conference_system.service;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.exception.DeadlinePassedException;
import com.guseva.conference_system.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import static com.guseva.conference_system.support.TestData.request;
import static com.guseva.conference_system.support.TestData.user;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Срок Т1 в прошлом: подавать, менять и отзывать нельзя.
@SpringBootTest(properties = "conference.deadline-t1=2000-01-01T00:00:00Z")
@Import(TestcontainersConfiguration.class)
@Transactional
class ApplicationServiceDeadlineTest {

    @Autowired ApplicationService service;
    @Autowired UserRepository users;

    @Test
    void submitAfterDeadlineFails() {
        User ivanov = user(users, "Иванов");
        assertThatThrownBy(() -> service.submit(ivanov.getId(), request("Название", 2, ivanov.getId())))
                .isInstanceOf(DeadlinePassedException.class);
    }

    @Test
    void updateAndWithdrawAfterDeadlineFail() {
        User ivanov = user(users, "Иванов");
        assertThatThrownBy(() -> service.update(ivanov.getId(), 1L, request("Название", 2, ivanov.getId())))
                .isInstanceOf(DeadlinePassedException.class);
        assertThatThrownBy(() -> service.withdraw(ivanov.getId(), 1L))
                .isInstanceOf(DeadlinePassedException.class);
    }
}
