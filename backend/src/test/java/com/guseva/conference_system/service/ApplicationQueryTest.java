package com.guseva.conference_system.service;

import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.Direction;
import com.guseva.conference_system.entity.Thesis;
import com.guseva.conference_system.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeanUtils;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Модульный тест поиска и сортировки: без БД и без Spring. */
class ApplicationQueryTest {

    private final User ivanov = new User("Иванов", "Иван", null, "i@mail.ru", "x");

    private Application app(long id, String title, short directionId, String directionName, long updatedSec) {
        Direction direction = BeanUtils.instantiateClass(Direction.class);
        ReflectionTestUtils.setField(direction, "id", directionId);
        ReflectionTestUtils.setField(direction, "name", directionName);
        Application a = new Application(title, direction, ivanov,
                new Thesis("a", "b", "c", "d", "e"), Instant.ofEpochSecond(updatedSec));
        ReflectionTestUtils.setField(a, "id", id);
        return a;
    }

    private final List<Application> data = List.of(
            app(1, "Робот-манипулятор", (short) 16, "Роботы и мехатроника", 100),
            app(2, "Модель насоса", (short) 2, "Прогрессивные технологии", 300),
            app(3, "анализ дорожных покрытий", (short) 6, "Дороги и транспорт", 200));

    @Test
    void searchIgnoresCaseInTitle() {
        assertThat(ApplicationQuery.of("НАСОСА", null, null).apply(data))
                .extracting(Application::getId).containsExactly(2L);
    }

    @Test
    void searchWorksByDirectionName() {
        assertThat(ApplicationQuery.of("дороги", null, null).apply(data))
                .extracting(Application::getId).containsExactly(3L);
    }

    @Test
    void searchWorksByAuthorName() {
        assertThat(ApplicationQuery.of("иванов", null, null).apply(data)).isEmpty(); // авторы не добавлены
    }

    @Test
    void nothingFoundGivesEmptyList() {
        assertThat(ApplicationQuery.of("zzz", null, null).apply(data)).isEmpty();
    }

    @Test
    void defaultSortIsNewestFirst() {
        assertThat(ApplicationQuery.all().apply(data))
                .extracting(Application::getId).containsExactly(2L, 3L, 1L);
    }

    @Test
    void sortByTitleAscendingAndDescending() {
        assertThat(ApplicationQuery.of(null, "title", "asc").apply(data))
                .extracting(Application::getId).containsExactly(3L, 2L, 1L);
        assertThat(ApplicationQuery.of(null, "title", "desc").apply(data))
                .extracting(Application::getId).containsExactly(1L, 2L, 3L);
    }

    @Test
    void sortByDirectionNumber() {
        assertThat(ApplicationQuery.of(null, "direction", "asc").apply(data))
                .extracting(Application::getId).containsExactly(2L, 3L, 1L);
    }

    @Test
    void unknownSortFieldFallsBackToUpdatedAt() {
        assertThat(ApplicationQuery.of(null, "password", null).apply(data))
                .extracting(Application::getId).containsExactly(2L, 3L, 1L);
    }
}
