package com.n4marco.aoraforumbackend.integration.mail.model;

import java.util.List;
import java.util.Objects;

public record EmailMessage(
        List<String> recipients,
        String subject,
        String textBody,
        String htmlBody
) {

    public EmailMessage {
        Objects.requireNonNull(recipients, "recipients must not be null");
        if (recipients.isEmpty() || recipients.stream().anyMatch(recipient -> recipient == null || recipient.isBlank())) {
            throw new IllegalArgumentException("At least one valid recipient is required");
        }
        recipients = List.copyOf(recipients);
        if (subject == null || subject.isBlank()) {
            throw new IllegalArgumentException("Email subject is required");
        }
        if ((textBody == null || textBody.isBlank()) && (htmlBody == null || htmlBody.isBlank())) {
            throw new IllegalArgumentException("Email content is required");
        }
    }
}
