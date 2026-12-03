package com.guseva.conference_system.security;

import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.service.UserRoleService;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Права берутся из БД при каждом запросе, поэтому смена роли действует сразу,
 * а не после истечения токена. Участником (ROLE_PARTICIPANT) является каждый
 */
@Component
public class UserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRoleService roles;

    public UserJwtAuthenticationConverter(UserRoleService roles) {
        this.roles = roles;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_PARTICIPANT"));

        try {
            long userId = Long.parseLong(jwt.getSubject());
            for (DirectionRole role : roles.rolesOf(userId)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
            }
        } catch (NumberFormatException ignored) {
            // Чужой токен без числового sub: остаётся только роль участника.
        }
        return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
    }
}
