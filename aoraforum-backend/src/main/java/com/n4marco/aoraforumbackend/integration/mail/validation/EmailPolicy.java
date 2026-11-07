package com.n4marco.aoraforumbackend.integration.mail.validation;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.regex.Pattern;

@Component
public class EmailPolicy {

    private static final int MAX_LENGTH = 320;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    public String normalizeAndValidate(String email) {
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > MAX_LENGTH || !EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new AuthException(
                    HttpStatus.BAD_REQUEST,
                    "ERR_AUTH_INVALID_EMAIL",
                    "Email không đúng định dạng."
            );
        }
        return normalized;
    }
}
