package com.n4marco.aoraforumbackend.core.exceptions;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;

public record ApiErrorResponse(
        int status,
        String errorCode,
        String message,
        Instant timestamp,
        List<FieldViolation> violations
) {
    public static ApiErrorResponse of(HttpStatus status, String errorCode, String message) {
        return new ApiErrorResponse(
                status.value(),
                errorCode,
                message,
                Instant.now(),
                null
        );
    }

    public ApiErrorResponse withViolations(List<FieldViolation> violations) {
        return new ApiErrorResponse(status, errorCode, message, timestamp, violations);
    }

    public record FieldViolation(String field, String message) {}
}
