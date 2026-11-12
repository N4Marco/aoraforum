package com.n4marco.aoraforumbackend.modules.notification.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.DeviceTokenRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPreferenceRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPreferenceResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.UnreadNotificationResponse;
import com.n4marco.aoraforumbackend.modules.notification.service.DeviceTokenService;
import jakarta.validation.Valid;
import com.n4marco.aoraforumbackend.modules.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;
    private final DeviceTokenService devices;

    @GetMapping("/{id}")
    public NotificationResponse detail(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return service.detail(actor.userId(), id);
    }

    @GetMapping("/unread-count")
    public UnreadNotificationResponse unread(@AuthenticationPrincipal AuthPrincipal actor) {
        return service.unread(actor.userId());
    }

    @PostMapping("/devices")
    public void registerDevice(@AuthenticationPrincipal AuthPrincipal actor, @Valid @RequestBody DeviceTokenRequest request) {
        devices.register(actor, request.token());
    }

    @DeleteMapping("/devices")
    public void disableDevice(@AuthenticationPrincipal AuthPrincipal actor) {
        devices.disable(actor);
    }

    @GetMapping("/preferences")
    public NotificationPreferenceResponse preferences(@AuthenticationPrincipal AuthPrincipal actor) {
        return service.preferences(actor.userId());
    }

    @PutMapping("/preferences")
    public NotificationPreferenceResponse updatePreferences(@AuthenticationPrincipal AuthPrincipal actor,
                                                             @Valid @RequestBody NotificationPreferenceRequest request) {
        return service.updatePreferences(actor.userId(), request.communityPush());
    }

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
