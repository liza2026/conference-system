package com.guseva.conference_system.mapper;

import org.springframework.stereotype.Component;

import com.guseva.conference_system.dto.ApplicationResponse;
import com.guseva.conference_system.dto.AuthorResponse;
import com.guseva.conference_system.dto.DirectionResponse;
import com.guseva.conference_system.dto.ThesisResponse;
import com.guseva.conference_system.entity.Application;
import com.guseva.conference_system.entity.Author;
import com.guseva.conference_system.entity.Direction;
import com.guseva.conference_system.entity.Thesis;

/** Превращает сущности в ответы API */
@Component
public class ApplicationMapper {

    public ApplicationResponse toResponse(Application a) {
        return new ApplicationResponse(
                a.getId(),
                a.getTitle(),
                a.getDirection().getId(),
                a.getDirection().getName(),
                a.getStatus(),
                a.getSubmitter().getId(),
                toResponse(a.getThesis()),
                a.getAuthors().stream().map(this::toResponse).toList(),
                a.getCreatedAt(),
                a.getUpdatedAt(),
                a.getOrganizerComment()
        );
    }

    public DirectionResponse toResponse(Direction d) {
        return new DirectionResponse(d.getId(), d.getName());
    }

    private ThesisResponse toResponse(Thesis t) {
        return new ThesisResponse(
                t.getNovelty(), t.getGoals(), t.getMethods(), t.getResults(), t.getSourcesReview());
    }

    private AuthorResponse toResponse(Author a) {
        return new AuthorResponse(
                a.getPosition(),
                a.getUser().getId(),
                a.getUser().getLastName(),
                a.getUser().getFirstName(),
                a.getUser().getMiddleName(),
                a.getUser().getEmail()
        );
    }
}
