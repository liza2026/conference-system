package com.guseva.conference_system.dto;

import java.util.List;

/** Текущий пользователь и его роли (PARTICIPANT есть у всех) */
public record AuthResponse(
        Long id,
        String lastName,
        String firstName,
        String middleName,
        String email,
        List<String> roles
) {
}
