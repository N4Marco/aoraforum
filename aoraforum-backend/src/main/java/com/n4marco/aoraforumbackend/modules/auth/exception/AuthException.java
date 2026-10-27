package com.n4marco.aoraforumbackend.modules.auth.exception;

import org.springframework.http.HttpStatus;

public class AuthException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;
    private final Long retryAfterSeconds;

    public AuthException(HttpStatus status, String errorCode, String message) {
        this(status, errorCode, message, null);
    }

    public AuthException(
            HttpStatus status,
            String errorCode,
            String message,
            Long retryAfterSeconds
    ) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public Long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
