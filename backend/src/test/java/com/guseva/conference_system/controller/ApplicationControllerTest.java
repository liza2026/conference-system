package com.guseva.conference_system.controller;

import static com.guseva.conference_system.support.TestData.json;
import static com.guseva.conference_system.support.TestData.user;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest(properties = "conference.deadline-t1=2099-12-31T23:59:59Z")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ApplicationControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired UserRepository users;

    private JwtRequestPostProcessor as(User u) {
        return jwt().jwt(j -> j.subject(u.getId().toString()));
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder builder,
                               User as, String body) throws Exception {
        return mockMvc.perform(builder.with(as(as)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long submitValid(User u) throws Exception {
        String body = send(post("/api/applications"), u, json("Название", 2, u.getId()))
                .andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void submitReturns201WithThesisAndStatus() throws Exception {
        User u = user(users, "Иванов");
        send(post("/api/applications"), u, json("Название", 2, u.getId()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.submitterId").value(u.getId()))
                .andExpect(jsonPath("$.thesis.novelty").value("Новизна"))
                .andExpect(jsonPath("$.authors[0].lastName").value("Иванов"));
    }

    @Test
    void unauthenticatedGets401() throws Exception {
        mockMvc.perform(get("/api/applications")).andExpect(status().isUnauthorized());
    }

    @Test
    void postWithoutCsrfTokenGets403() throws Exception {
        User u = user(users, "Иванов");
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Название", 2, u.getId())))
                .andExpect(status().isForbidden());
    }

    @Test
    void missingThesisFieldGets400() throws Exception {
        User u = user(users, "Иванов");
        String body = """
                {"title":"Название","directionId":2,"authors":[{"userId":%d}],
                 "thesis":{"novelty":"","goals":"Цель","methods":"М","results":"Р","sourcesReview":"И"}}
                """.formatted(u.getId());
        send(post("/api/applications"), u, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['thesis.novelty']").exists());
    }

    @Test
    void threeAuthorsAndNoAuthorsGet400() throws Exception {
        User u = user(users, "Иванов");
        User b = user(users, "Б");
        User c = user(users, "В");
        send(post("/api/applications"), u, json("Название", 2, u.getId(), b.getId(), c.getId()))
                .andExpect(status().isBadRequest());
        send(post("/api/applications"), u, json("Название", 2))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownDirectionGets404() throws Exception {
        User u = user(users, "Иванов");
        send(post("/api/applications"), u, json("Название", 99, u.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateMarksChanged() throws Exception {
        User u = user(users, "Иванов");
        long id = submitValid(u);
        send(put("/api/applications/{id}", id), u, json("Новое название", 7, u.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Новое название"))
                .andExpect(jsonPath("$.directionId").value(7))
                .andExpect(jsonPath("$.status").value("CHANGED"));
    }

    @Test
    void withdrawTwiceGets409() throws Exception {
        User u = user(users, "Иванов");
        long id = submitValid(u);

        mockMvc.perform(post("/api/applications/{id}/withdraw", id).with(as(u)).with(csrf()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("WITHDRAWN"));
        mockMvc.perform(post("/api/applications/{id}/withdraw", id).with(as(u)).with(csrf()))
                .andExpect(status().isConflict());
    }

    @Test
    void strangerGets403OnReadChangeAndWithdraw() throws Exception {
        User owner = user(users, "Иванов");
        User stranger = user(users, "Чужой");
        long id = submitValid(owner);

        mockMvc.perform(get("/api/applications/{id}", id).with(as(stranger))).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/applications/{id}/withdraw", id).with(as(stranger)).with(csrf()))
                .andExpect(status().isForbidden());
        send(put("/api/applications/{id}", id), stranger, json("Взлом", 2, stranger.getId()))
                .andExpect(status().isForbidden());
    }

    @Test
    void listShowsOnlyOwnApplicationsSortedAndSearchable() throws Exception {
        User u = user(users, "Иванов");
        User other = user(users, "Другой");
        send(post("/api/applications"), u, json("Бета", 2, u.getId())).andExpect(status().isCreated());
        send(post("/api/applications"), u, json("Альфа", 2, u.getId())).andExpect(status().isCreated());
        send(post("/api/applications"), other, json("Чужая", 2, other.getId())).andExpect(status().isCreated());

        mockMvc.perform(get("/api/applications").param("sortBy", "title").param("order", "asc").with(as(u)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Альфа"));

        mockMvc.perform(get("/api/applications").param("q", "БЕТ").with(as(u)))
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/applications").param("q", "нет такой").with(as(u)))
                .andExpect(jsonPath("$.length()").value(0));
    }
}
