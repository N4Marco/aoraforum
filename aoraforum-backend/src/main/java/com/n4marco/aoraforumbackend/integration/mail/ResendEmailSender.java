package com.n4marco.aoraforumbackend.integration.mail;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.services.mail.EmailMessage;
import com.n4marco.aoraforumbackend.core.services.mail.EmailSender;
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

    public ResendEmailSender(
            ApplicationProperties applicationProperties,
            RestClient.Builder restClientBuilder
    ) {
        this.applicationProperties = applicationProperties;
        String apiKey = applicationProperties.email().resendApiKey();
        if (!StringUtils.hasText(apiKey)) {
            throw new IllegalStateException("RESEND_API_KEY is required when Resend email is enabled");
        }
        this.restClient = restClientBuilder
                .baseUrl(applicationProperties.email().resendApiUrl())
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .build();
    }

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
