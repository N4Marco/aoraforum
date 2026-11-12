package com.n4marco.aoraforumbackend.modules.notification.dto;

import java.util.List;

public record NotificationPageResponse(List<NotificationResponse> items, String nextCursor, long unread) {}
