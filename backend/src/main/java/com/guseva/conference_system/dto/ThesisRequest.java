package com.guseva.conference_system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.util.StringUtils;

/** Тезисы работы */
public record ThesisRequest(
        @NotBlank @Size(max = 5000) String novelty,
        @NotBlank @Size(max = 5000) String goals,
        @NotBlank @Size(max = 5000) String methods,
        @NotBlank @Size(max = 5000) String results,
        @NotBlank @Size(max = 5000) String sourcesReview
) {
    public ThesisRequest {
        novelty = StringUtils.trimWhitespace(novelty);
        goals = StringUtils.trimWhitespace(goals);
        methods = StringUtils.trimWhitespace(methods);
        results = StringUtils.trimWhitespace(results);
        sourcesReview = StringUtils.trimWhitespace(sourcesReview);
    }
}
