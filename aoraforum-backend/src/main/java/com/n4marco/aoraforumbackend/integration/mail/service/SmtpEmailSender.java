package com.n4marco.aoraforumbackend.integration.mail.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import jakarta.mail.MessagingException;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.email.provider", havingValue = "smtp")
public class SmtpEmailSender implements EmailSender {

    private final JavaMailSender mailSender;
    private final ApplicationProperties applicationProperties;

    // Gửi email qua SMTP.
    @Override
    public void send(EmailMessage email) {
        var message = mailSender.createMimeMessage();
        try {
            var helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );
            helper.setFrom(applicationProperties.email().from());
            helper.setTo(email.recipients().toArray(String[]::new));
            helper.setSubject(email.subject());
            if (StringUtils.hasText(email.htmlBody())) {
                helper.setText(email.textBody() == null ? "" : email.textBody(), email.htmlBody());
            } else {
                helper.setText(email.textBody(), false);
            }
        } catch (MessagingException exception) {
            throw new MailPreparationException("Could not prepare email", exception);
        }
        mailSender.send(message);
    }
}
