package com.n4marco.aoraforumbackend.modules.notification.model;

import java.util.UUID;

public record FcmRecipient(UUID id, String token) {
}
