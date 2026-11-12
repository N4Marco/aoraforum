package com.n4marco.aoraforumbackend.modules.administration.dto;

import java.util.List;

public record AccountPageResponse(List<AccountResponse> items, boolean hasMore) {
}
