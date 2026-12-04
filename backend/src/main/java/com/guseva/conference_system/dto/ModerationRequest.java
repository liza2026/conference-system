package com.guseva.conference_system.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.util.StringUtils;

public record ModerationRequest(
        @NotNull
        ModerationDecision decision,

        @Size(max = 2000)
        String comment
) {
    public ModerationRequest {
        comment = StringUtils.hasText(comment) ? comment.trim() : null;
    }
}