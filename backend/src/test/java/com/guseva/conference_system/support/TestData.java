package com.guseva.conference_system.support;

import com.guseva.conference_system.dto.ApplicationRequest;
import com.guseva.conference_system.dto.AuthorRequest;
import com.guseva.conference_system.dto.ThesisRequest;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.DirectionUserRole;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.repository.DirectionRepository;
import com.guseva.conference_system.repository.DirectionUserRoleRepository;
import com.guseva.conference_system.repository.UserRepository;

import java.util.List;
import java.util.UUID;

/** Создание тестовых данных в БД. */
public final class TestData {

    private TestData() {
    }

    public static User user(UserRepository users, String lastName) {
        User saved = users.save(new User(lastName, "Иван", "Иванович",
                "user-" + UUID.randomUUID() + "@mail.ru", "test-password-hash"));
        users.flush();
        return saved;
    }

    public static void grant(DirectionUserRoleRepository roles, DirectionRepository directions,
                             User user, int directionId, DirectionRole role) {
        roles.saveAndFlush(new DirectionUserRole(
                user, directions.findById((short) directionId).orElseThrow(), role));
    }

    public static ThesisRequest thesis() {
        return new ThesisRequest("Новизна", "Цель и задачи", "Методы", "Результаты", "Обзор источников");
    }

    public static ApplicationRequest request(String title, int directionId, Long... authorIds) {
        return new ApplicationRequest(title, (short) directionId,
                java.util.Arrays.stream(authorIds).map(AuthorRequest::new).toList(), thesis());
    }

    public static String json(String title, int directionId, Long... authorIds) {
        String authors = String.join(",", java.util.Arrays.stream(authorIds)
                .map(id -> "{\"userId\":" + id + "}").toList());
        return """
                {"title":"%s","directionId":%d,"authors":[%s],
                 "thesis":{"novelty":"Новизна","goals":"Цель","methods":"Методы",
                           "results":"Результаты","sourcesReview":"Источники"}}
                """.formatted(title, directionId, authors);
    }

    public static List<Long> ids(Long... ids) {
        return List.of(ids);
    }
}
