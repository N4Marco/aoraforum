package com.n4marco.aoraforumbackend.integration.mail.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "app.email.provider", havingValue = "resend")
public class ResendEmailSender implements EmailSender {

    private final ApplicationProperties applicationProperties;
    private final RestClient restClient;

    // Cấu hình client Resend.
    public ResendEmailSender(
            ApplicationProperties applicationProperties,
            RestClient.Builder restClientBuilder
    ) {
        this.applicationProperties = applicationProperties;
        String apiKey = applicationProperties.email().resendApiKey();
        this.restClient = restClientBuilder
                .baseUrl(applicationProperties.email().resendApiUrl())
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .build();
    }

    // Gửi email qua Resend.
    @Override
    public void send(EmailMessage message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("from", applicationProperties.email().from());
        payload.put("to", message.recipients());
        payload.put("subject", message.subject());
        if (StringUtils.hasText(message.textBody())) {
            payload.put("text", message.textBody());
        }
        if (StringUtils.hasText(message.htmlBody())) {
            payload.put("html", message.htmlBody());
        }

        restClient.post()
                .uri("/emails")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
    }
}
