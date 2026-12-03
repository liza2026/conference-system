package com.guseva.conference_system.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Настройки токена и cookie (префикс conference.security в application.properties) */
@ConfigurationProperties(prefix = "conference.security")
public record SecurityProperties(
        String issuer,
        long accessTokenMinutes,
        boolean cookieSecure
) {
}
