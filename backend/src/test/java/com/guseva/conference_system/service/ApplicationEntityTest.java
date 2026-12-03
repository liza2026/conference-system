package com.guseva.conference_system.service;

import com.guseva.conference_system.entity.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeanUtils;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/** Модульный тест поведения заявки (без БД). */
class ApplicationEntityTest {

    private static User user(long id) {
        User u = new User("Иванов", "Иван", null, "u" + id + "@mail.ru", "x");
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    private Application application() {
        return new Application("Название", BeanUtils.instantiateClass(Direction.class), user(1),
                new Thesis("a", "b", "c", "d", "e"), Instant.EPOCH);
    }

    @Test
    void newApplicationIsSubmitted() {
        assertThat(application().getStatus()).isEqualTo(ApplicationStatus.SUBMITTED);
    }

    @Test
    void changeSetsStatusChangedAndNewThesis() {
        Application a = application();
        a.change("Новое", BeanUtils.instantiateClass(Direction.class), new Thesis("1", "2", "3", "4", "5"), Instant.ofEpochSecond(5));

        assertThat(a.getStatus()).isEqualTo(ApplicationStatus.CHANGED);
        assertThat(a.getTitle()).isEqualTo("Новое");
        assertThat(a.getThesis().getGoals()).isEqualTo("2");
        assertThat(a.isActive()).isTrue();
    }

    @Test
    void withdrawnApplicationIsNotActive() {
        Application a = application();
        a.withdraw(Instant.ofEpochSecond(5));
        assertThat(a.isActive()).isFalse();
    }

    @Test
    void ownershipIsBySubmitterOrAuthor() {
        Application a = application();
        a.addAuthor(user(2));

        assertThat(a.isSubmittedBy(1L)).isTrue();
        assertThat(a.isSubmittedBy(2L)).isFalse();
        assertThat(a.isOwnedBy(2L)).isTrue();
        assertThat(a.isOwnedBy(3L)).isFalse();
    }
}
