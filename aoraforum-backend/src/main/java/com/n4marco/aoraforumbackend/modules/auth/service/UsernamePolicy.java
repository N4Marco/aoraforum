package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class UsernamePolicy {

    // Chuẩn hóa và kiểm username.
    public String normalizeAndValidate(String username) {
        String normalized = username.trim();
        if (normalized.length() < 3 || normalized.length() > 50) {
            throw new AuthException(
                    HttpStatus.BAD_REQUEST,
                    "ERR_AUTH_INVALID_USERNAME",
                    "Tên người dùng cần có từ 3 đến 50 ký tự."
            );
        }
        return normalized;
    }
}
