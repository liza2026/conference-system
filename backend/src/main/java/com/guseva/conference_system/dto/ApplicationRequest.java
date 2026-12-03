package com.guseva.conference_system.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.util.StringUtils;

/**
 * Данные заявки, которые вводит участник.
 * Подающий заявку не передаётся: сервер берёт его из токена.
 */
public record ApplicationRequest(
        @NotBlank
        @Size(max = 500)
        String title,

        @NotNull
        Short directionId,

        @NotEmpty
        @Size(max = 2)
        List<@Valid AuthorRequest> authors,

        @NotNull
        @Valid
        ThesisRequest thesis
) {

    public ApplicationRequest {
        title = StringUtils.trimWhitespace(title);
    }
}
