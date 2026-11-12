package com.n4marco.aoraforumbackend.modules.notification.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    @GetMapping
    public NotificationPageResponse list(@AuthenticationPrincipal AuthPrincipal actor,
                                         @RequestParam(required = false) String cursor) {
        return service.list(actor.userId(), cursor);
    }

    @PostMapping("/{id}/read")
    public void read(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        service.read(actor.userId(), id);
    }

    @PostMapping("/read-all")
    public void readAll(@AuthenticationPrincipal AuthPrincipal actor) {
        service.readAll(actor.userId());
    }
}
