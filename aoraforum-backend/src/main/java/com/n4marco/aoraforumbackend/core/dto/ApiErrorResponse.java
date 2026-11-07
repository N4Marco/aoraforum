package com.n4marco.aoraforumbackend.core.dto;

import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.List;

public record ApiErrorResponse(
        int status,
        String errorCode,
        String message,
        Instant timestamp,
        List<FieldViolation> violations
) {
    public static ApiErrorResponse from(HttpStatus status, String errorCode, String message) {
        return new ApiErrorResponse(
                status.value(),
                errorCode,
                message,
                Instant.now(),
                null
        );
    }

    public record FieldViolation(String field, String message) {}
}
