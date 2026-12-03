package com.guseva.conference_system.security;

import org.springframework.security.core.Authentication;

/** Номер текущего пользователя из аутентификации (sub токена) */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static Long id(Authentication authentication) {
        return Long.valueOf(authentication.getName());
    }
}
