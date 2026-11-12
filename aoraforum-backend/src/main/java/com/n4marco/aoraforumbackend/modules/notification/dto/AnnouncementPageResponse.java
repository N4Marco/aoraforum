package com.n4marco.aoraforumbackend.modules.notification.dto;

import java.util.List;

public record AnnouncementPageResponse(List<AnnouncementResponse> items, boolean hasMore) {
}
