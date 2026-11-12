package com.n4marco.aoraforumbackend.modules.notification.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementCancelRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementResponse;
import com.n4marco.aoraforumbackend.modules.notification.service.AnnouncementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/announcements")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminAnnouncementController {

    private final AnnouncementService service;

    @GetMapping
    public AnnouncementPageResponse list(@AuthenticationPrincipal AuthPrincipal actor,
                                         @RequestParam(defaultValue = "") String status, @RequestParam(defaultValue = "0") int page) {
        return service.list(actor.userId(), status, page);
    }

    @GetMapping("/{id}")
    public AnnouncementResponse detail(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return service.detail(id, actor.userId(), true);
    }

    @PutMapping("/{id}")
    public AnnouncementResponse save(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                      @Valid @RequestBody AnnouncementRequest request) {
        return service.save(id, actor.userId(), request);
    }

    @PostMapping("/{id}/cancel")
    public AnnouncementResponse cancel(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                        @Valid @RequestBody AnnouncementCancelRequest request) {
        return service.cancel(id, actor.userId(), request);
    }
}
