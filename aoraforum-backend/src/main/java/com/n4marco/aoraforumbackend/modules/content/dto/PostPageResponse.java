package com.n4marco.aoraforumbackend.modules.content.dto;

import java.util.List;

public record PostPageResponse(
        List<PostSummaryResponse> items,
        String nextCursor
) {}
