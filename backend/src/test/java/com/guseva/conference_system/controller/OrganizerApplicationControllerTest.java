package com.guseva.conference_system.controller;

import com.guseva.conference_system.TestcontainersConfiguration;
import com.guseva.conference_system.entity.DirectionRole;
import com.guseva.conference_system.entity.User;
import com.guseva.conference_system.repository.DirectionRepository;
import com.guseva.conference_system.repository.DirectionUserRoleRepository;
import com.guseva.conference_system.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

import static com.guseva.conference_system.support.TestData.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "conference.deadline-t1=2099-12-31T23:59:59Z")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class OrganizerApplicationControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired UserRepository users;
    @Autowired DirectionRepository directions;
    @Autowired DirectionUserRoleRepository roles;

    private JwtRequestPostProcessor organizer(User u) {
        return jwt().jwt(j -> j.subject(u.getId().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"),
                        new SimpleGrantedAuthority("ROLE_ORGANIZER"));
    }

    private JwtRequestPostProcessor participant(User u) {
        return jwt().jwt(j -> j.subject(u.getId().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"));
    }

    private long submit(User author, int directionId) throws Exception {
        String body = mockMvc.perform(post("/api/applications").with(participant(author)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Работа", directionId, author.getId())))
                .andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void plainParticipantGets403() throws Exception {
        User u = user(users, "Участник");
        mockMvc.perform(get("/api/organizer/applications").with(participant(u)))
                .andExpect(status().isForbidden());
    }

    @Test
    void anonymousGets401() throws Exception {
        mockMvc.perform(get("/api/organizer/applications")).andExpect(status().isUnauthorized());
    }

    @Test
    void organizerSeesApplicationsOfOwnDirectionWithThesis() throws Exception {
        User org = user(users, "Организатор");
        grant(roles, directions, org, 2, DirectionRole.ORGANIZER);
        User author = user(users, "Автор");
        long mine = submit(author, 2);
        submit(author, 7);

        mockMvc.perform(get("/api/organizer/applications").with(organizer(org)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(mine));

        mockMvc.perform(get("/api/organizer/applications/{id}", mine).with(organizer(org)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.thesis.goals").value("Цель"));
    }

    @Test
    void organizerGets403ForForeignDirectionApplication() throws Exception {
        User org = user(users, "Организатор");
        grant(roles, directions, org, 2, DirectionRole.ORGANIZER);
        User author = user(users, "Автор");
        long foreign = submit(author, 7);

        mockMvc.perform(get("/api/organizer/applications/{id}", foreign).with(organizer(org)))
                .andExpect(status().isForbidden());
    }

    @Test
    void organizerCannotChangeApplicationsThroughOrganizerApi() throws Exception {
        User org = user(users, "Организатор");
        grant(roles, directions, org, 2, DirectionRole.ORGANIZER);
        User author = user(users, "Автор");
        long id = submit(author, 2);

        mockMvc.perform(post("/api/applications/{id}/withdraw", id).with(organizer(org)).with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void organizerListsOwnDirections() throws Exception {
        User org = user(users, "Организатор");
        grant(roles, directions, org, 2, DirectionRole.ORGANIZER);

        mockMvc.perform(get("/api/organizer/directions").with(organizer(org)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(2));
    }
}
