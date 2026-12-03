package com.guseva.conference_system.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;

/**
 * Берёт JWT из HttpOnly-cookie. На открытых эндпоинтах cookie игнорируется,
 * чтобы просроченный или чужой токен (например, после перезапуска бэкенда) не мешал войти заново
 */
public class CookieBearerTokenResolver implements BearerTokenResolver {

    /** Открытые эндпоинты: вход, выход, получение XSRF-cookie и регистрация. */
    private boolean isOpenEndpoint(HttpServletRequest request, String path) {
        return path.equals("/api/auth/login")
                || path.equals("/api/auth/logout")
                || path.equals("/api/auth/csrf")
                || path.equals("/api/users") && "POST".equals(request.getMethod());
    }

    @Override
    public String resolve(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (isOpenEndpoint(request, path)) {
            return null;
        }
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (AuthCookies.ACCESS_TOKEN.equals(cookie.getName())
                    && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
