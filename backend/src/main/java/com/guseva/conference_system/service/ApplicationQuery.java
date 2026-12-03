package com.guseva.conference_system.service;

import java.util.*;

import com.guseva.conference_system.entity.Application;

/**
 * Поиск и сортировка списка заявок.
 * Поиск без учёта регистра по названию работы, названию направления и ФИО авторов.
 */
public final class ApplicationQuery {

    private final String text;
    private final String sortBy;
    private final boolean descending;

    private ApplicationQuery(String text, String sortBy, boolean descending) {
        this.text = text;
        this.sortBy = sortBy;
        this.descending = descending;
    }

    /** sortBy: id, title, direction, status, updatedAt. Неизвестное поле заменяется на updatedAt. */
    private static final Set<String> FIELDS = Set.of("id", "title", "direction", "status", "updatedAt");

    public static ApplicationQuery of(String text, String sortBy, String order) {
        String normalizedText = text == null ? "" : text.trim().toLowerCase(Locale.ROOT);
        String field = sortBy != null && FIELDS.contains(sortBy) ? sortBy : "updatedAt";
        boolean desc = order == null ? "updatedAt".equals(field) : "desc".equalsIgnoreCase(order);
        return new ApplicationQuery(normalizedText, field, desc);
    }

    public static ApplicationQuery all() {
        return of(null, null, null);
    }

    public List<Application> apply(Collection<Application> source) {
        Comparator<Application> comparator = comparator();
        if (descending) {
            comparator = comparator.reversed();
        }
        return source.stream()
                .filter(this::matches)
                .sorted(comparator)
                .toList();
    }

    private boolean matches(Application a) {
        if (text.isEmpty()) {
            return true;
        }
        if (contains(a.getTitle()) || contains(a.getDirection().getName())) {
            return true;
        }
        return a.getAuthors().stream().anyMatch(author ->
                contains(author.getUser().getLastName())
                        || contains(author.getUser().getFirstName())
                        || contains(author.getUser().getMiddleName()));
    }

    private boolean contains(String value) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(text);
    }

    private Comparator<Application> comparator() {
        return switch (sortBy) {
            case "id" -> Comparator.comparing(Application::getId);
            case "title" -> Comparator.<Application, String>comparing(a -> a.getTitle().toLowerCase(Locale.ROOT));
            case "direction" -> Comparator.<Application, Short>comparing(a -> a.getDirection().getId());
            case "status" -> Comparator.comparing(Application::getStatus);
            default -> Comparator.comparing(Application::getUpdatedAt);
        };
    }
}
