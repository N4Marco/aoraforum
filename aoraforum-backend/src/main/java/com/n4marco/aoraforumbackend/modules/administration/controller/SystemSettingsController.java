package com.n4marco.aoraforumbackend.modules.administration.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsRequest;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsResponse;
import com.n4marco.aoraforumbackend.modules.administration.service.SystemSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/system-settings")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class SystemSettingsController {

    private final SystemSettingsService service;

    @GetMapping
    public SystemSettingsResponse get(@AuthenticationPrincipal AuthPrincipal actor) {
        return service.get(actor.userId());
    }

    @PutMapping
    public SystemSettingsResponse update(@AuthenticationPrincipal AuthPrincipal actor,
                                         @Valid @RequestBody SystemSettingsRequest request) {
        return service.update(actor.userId(), request);
    }
}
