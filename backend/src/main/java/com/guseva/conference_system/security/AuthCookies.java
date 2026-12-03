package com.guseva.conference_system.security;

import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Cookie с access-токеном: HttpOnly (JavaScript её не читает, защита от XSS) и SameSite=Lax.
 * От XSRF защищает отдельная cookie XSRF-TOKEN (см. SecurityConfig).
 */
@Component
public class AuthCookies {

    public static final String ACCESS_TOKEN = "access_token";

    private final SecurityProperties properties;
    private final JwtTokenService tokens;

    public AuthCookies(SecurityProperties properties, JwtTokenService tokens) {
        this.properties = properties;
        this.tokens = tokens;
    }

    public ResponseCookie create(String token) {
        return base(token).maxAge(tokens.lifetime()).build();
    }

    public ResponseCookie clear() {
        return base("").maxAge(0).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(ACCESS_TOKEN, value)
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Lax")
                .path("/");
    }
}
