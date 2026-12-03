package com.guseva.conference_system.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.guseva.conference_system.dto.ApplicationRequest;
import com.guseva.conference_system.dto.ApplicationResponse;
import com.guseva.conference_system.mapper.ApplicationMapper;
import com.guseva.conference_system.security.CurrentUser;
import com.guseva.conference_system.service.ApplicationQuery;
import com.guseva.conference_system.service.ApplicationService;

/** REST-интерфейс заявок участника */
@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService service;
    private final ApplicationMapper mapper;

    public ApplicationController(ApplicationService service, ApplicationMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse submit(@Valid @RequestBody ApplicationRequest request,
                                      Authentication authentication) {
        return mapper.toResponse(service.submit(CurrentUser.id(authentication), request));
    }

    @PutMapping("/{id}")
    public ApplicationResponse update(@PathVariable Long id,
                                      @Valid @RequestBody ApplicationRequest request,
                                      Authentication authentication) {
        return mapper.toResponse(service.update(CurrentUser.id(authentication), id, request));
    }

    /** Отозвать заявку */
    @PostMapping("/{id}/withdraw")
    public ApplicationResponse withdraw(@PathVariable Long id, Authentication authentication) {
        return mapper.toResponse(service.withdraw(CurrentUser.id(authentication), id));
    }

    @GetMapping("/{id}")
    public ApplicationResponse get(@PathVariable Long id, Authentication authentication) {
        return mapper.toResponse(service.get(CurrentUser.id(authentication), id));
    }

    /** Заявки текущего пользователя. q - поиск, sortBy - поле сортировки, order - asc или desc. */
    @GetMapping
    public List<ApplicationResponse> list(@RequestParam(required = false) String q,
                                          @RequestParam(required = false) String sortBy,
                                          @RequestParam(required = false) String order,
                                          Authentication authentication) {
        return service.list(CurrentUser.id(authentication), ApplicationQuery.of(q, sortBy, order))
                .stream().map(mapper::toResponse).toList();
    }
}
