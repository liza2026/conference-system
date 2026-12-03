package com.guseva.conference_system.controller;

import jakarta.validation.Valid;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.guseva.conference_system.dto.AuthResponse;
import com.guseva.conference_system.dto.LoginRequest;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.repository.UserRepository;
import com.guseva.conference_system.security.AuthCookies;
import com.guseva.conference_system.security.CurrentUser;
import com.guseva.conference_system.security.JwtTokenService;
import com.guseva.conference_system.service.UserRoleService;

/** Вход, выход и данные текущего пользователя. Токен выдаётся в HttpOnly-cookie. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository users;
    private final UserRoleService roles;
    private final JwtTokenService tokens;
    private final AuthCookies cookies;

    public AuthController(
            AuthenticationManager authenticationManager,
            UserRepository users,
            UserRoleService roles,
            JwtTokenService tokens,
            AuthCookies cookies) {
        this.authenticationManager = authenticationManager;
        this.users = users;
        this.roles = roles;
        this.tokens = tokens;
        this.cookies = cookies;
    }

    /** Нужен фронтенду, чтобы получить cookie XSRF-TOKEN до первого POST. */
    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf() {
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email()).orElse(null);

        if (user == null) {
            return unauthorized("Вы ещё не зарегистрированы. Создайте аккаунт.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        } catch (AuthenticationException exception) {
            return unauthorized("Неверный пароль. Попробуйте ещё раз.");
        }

        String token = tokens.issueAccessToken(user);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookies.create(token).toString())
                .body(toResponse(user));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me(Authentication authentication) {
        return users.findById(CurrentUser.id(authentication))
                .map(user -> ResponseEntity.ok(toResponse(user)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookies.clear().toString())
                .build();
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(
                user.getId(),
                user.getLastName(),
                user.getFirstName(),
                user.getMiddleName(),
                user.getEmail(),
                roles.roleNames(user.getId()));
    }

    private ResponseEntity<ProblemDetail> unauthorized(String message) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, message));
    }
}
