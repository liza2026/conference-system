package com.guseva.conference_system.security;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class CookieBearerTokenResolverTest {

    private final CookieBearerTokenResolver resolver = new CookieBearerTokenResolver();

    private MockHttpServletRequest request(String method, String uri, Cookie... cookies) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, uri);
        request.setRequestURI(uri);
        request.setCookies(cookies);
        return request;
    }

    @Test
    void readsTokenFromCookie() {
        assertThat(resolver.resolve(request("GET", "/api/applications", new Cookie("access_token", "abc"))))
                .isEqualTo("abc");
    }

    @Test
    void ignoresAuthorizationHeader() {
        MockHttpServletRequest request = request("GET", "/api/applications");
        request.addHeader("Authorization", "Bearer header-token");
        assertThat(resolver.resolve(request)).isNull();
    }

    @Test
    void noCookieMeansNoToken() {
        assertThat(resolver.resolve(request("GET", "/api/applications"))).isNull();
    }

    @Test
    void loginAndRegistrationIgnoreStaleCookie() {
        Cookie stale = new Cookie("access_token", "expired");
        assertThat(resolver.resolve(request("POST", "/api/auth/login", stale))).isNull();
        assertThat(resolver.resolve(request("POST", "/api/users", stale))).isNull();
        assertThat(resolver.resolve(request("GET", "/api/auth/csrf", stale))).isNull();
        assertThat(resolver.resolve(request("POST", "/api/auth/logout", stale))).isNull();
    }
}
