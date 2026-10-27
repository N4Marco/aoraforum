package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class PasswordPolicy {

    private static final int MIN_CHARACTERS = 8;
    private static final int MAX_BCRYPT_BYTES = 72;

    public void validate(String password) {
        boolean hasLetter = password.codePoints().anyMatch(Character::isLetter);
        boolean hasDigit = password.codePoints().anyMatch(Character::isDigit);
        int utf8Bytes = password.getBytes(StandardCharsets.UTF_8).length;

        if (password.length() < MIN_CHARACTERS
                || utf8Bytes > MAX_BCRYPT_BYTES
                || !hasLetter
                || !hasDigit) {
            throw new AuthException(
                    HttpStatus.BAD_REQUEST,
                    "ERR_AUTH_WEAK_PASSWORD",
                    "Mật khẩu cần có ít nhất 8 ký tự, gồm cả chữ và số."
            );
        }
    }
}
