package com.guseva.conference_system.security;

import com.guseva.conference_system.entity.User;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;

import static org.assertj.core.api.Assertions.assertThat;

/** Модульный тест выдачи и проверки JWT (без Spring и БД). */
class JwtTokenServiceTest {

    @Test
    void issuedTokenCarriesSubjectEmailAndExpiryAndIsVerifiable() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        KeyPair pair = generator.generateKeyPair();
        RSAKey key = new RSAKey.Builder((RSAPublicKey) pair.getPublic())
                .privateKey((RSAPrivateKey) pair.getPrivate()).keyID("test").build();

        JwtTokenService service = new JwtTokenService(
                new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key))),
                new SecurityProperties("http://issuer", 30, false));

        User user = new User("Иванов", "Иван", null, "ivan@mail.ru", "x");
        ReflectionTestUtils.setField(user, "id", 42L);

        String token = service.issueAccessToken(user);
        Jwt jwt = NimbusJwtDecoder.withPublicKey((RSAPublicKey) pair.getPublic()).build().decode(token);

        assertThat(jwt.getSubject()).isEqualTo("42");
        assertThat(jwt.<String>getClaim("email")).isEqualTo("ivan@mail.ru");
        assertThat(jwt.getIssuer().toString()).isEqualTo("http://issuer");
        assertThat(jwt.getExpiresAt()).isAfter(jwt.getIssuedAt());
    }
}
