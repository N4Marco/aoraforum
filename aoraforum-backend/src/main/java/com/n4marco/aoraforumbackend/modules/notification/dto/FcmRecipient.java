package com.n4marco.aoraforumbackend.modules.notification.dto;

import java.util.UUID;

public record FcmRecipient(UUID id, String token) {
}
