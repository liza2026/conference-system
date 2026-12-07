package com.guseva.conference_system.controller;

import com.guseva.conference_system.dto.ApplicationResponse;
import com.guseva.conference_system.dto.DirectionResponse;
import com.guseva.conference_system.dto.ModerationRequest;
import com.guseva.conference_system.mapper.ApplicationMapper;
import com.guseva.conference_system.security.CurrentUser;
import com.guseva.conference_system.service.ApplicationQuery;
import com.guseva.conference_system.service.OrganizerApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Просмотр заявок организатором направления. Доступ ограничен правилом /api/organizer/** в SecurityConfig. */
@RestController
@RequestMapping("/api/organizer")
public class OrganizerApplicationController {

    private final OrganizerApplicationService service;
    private final ApplicationMapper mapper;

    public OrganizerApplicationController(OrganizerApplicationService service, ApplicationMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    /** Направления, которыми руководит текущий пользователь */
    @GetMapping("/directions")
    public List<DirectionResponse> directions(Authentication authentication) {
        return service.myDirections(CurrentUser.id(authentication)).stream()
                .map(mapper::toResponse).toList();
    }

    @GetMapping("/applications")
    public List<ApplicationResponse> list(@RequestParam(required = false) Short directionId,
                                          @RequestParam(required = false) String q,
                                          @RequestParam(required = false) String sortBy,
                                          @RequestParam(required = false) String order,
                                          Authentication authentication) {
        return service.list(CurrentUser.id(authentication), directionId, ApplicationQuery.of(q, sortBy, order))
                .stream().map(mapper::toResponse).toList();
    }

    @GetMapping("/applications/{id}")
    public ApplicationResponse get(@PathVariable Long id, Authentication authentication) {
        return mapper.toResponse(service.get(CurrentUser.id(authentication), id));
    }

    /** Решение по заявке: утвердить, отклонить или отправить на доработку. */
    @PostMapping("/applications/{id}/decision")
    public ApplicationResponse decide(@PathVariable Long id,
                                      @Valid @RequestBody ModerationRequest request,
                                      Authentication authentication) {
        return mapper.toResponse(service.moderate(
                CurrentUser.id(authentication), id, request.decision(), request.comment()));
    }

    /** Удалить отозванную заявку своего направления. */
    @DeleteMapping("/applications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) {
        service.deleteWithdrawn(CurrentUser.id(authentication), id);
    }
}
