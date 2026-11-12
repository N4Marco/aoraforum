package com.n4marco.aoraforumbackend.modules.discovery.dto;

import java.util.List;
import java.util.UUID;

public record TrendingPageResponse(List<UUID> ids, String nextCursor) {}
