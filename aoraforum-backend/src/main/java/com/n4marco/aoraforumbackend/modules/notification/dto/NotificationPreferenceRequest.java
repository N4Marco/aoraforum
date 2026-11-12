package com.n4marco.aoraforumbackend.modules.notification.dto;

import jakarta.validation.constraints.NotNull;

public record NotificationPreferenceRequest(
        @NotNull
        Boolean communityPush
) {
}
