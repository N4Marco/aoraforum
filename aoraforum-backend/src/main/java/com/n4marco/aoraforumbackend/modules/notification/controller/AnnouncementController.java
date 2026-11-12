package com.n4marco.aoraforumbackend.modules.notification.controller;

import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementResponse;
import com.n4marco.aoraforumbackend.modules.notification.service.AnnouncementService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService service;

    @GetMapping("/maintenance")
    public List<AnnouncementResponse> maintenance() {
        return service.maintenance();
    }

    @GetMapping("/{id}")
    public AnnouncementResponse detail(@PathVariable UUID id) {
        return service.detail(id, null, false);
    }
}
