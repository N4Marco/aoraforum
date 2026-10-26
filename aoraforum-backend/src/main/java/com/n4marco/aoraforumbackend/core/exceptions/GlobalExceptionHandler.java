package com.n4marco.aoraforumbackend.core.exceptions;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import java.sql.SQLException;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final String UNIQUE_VIOLATION_SQL_STATE = "23505";

    // 404 Not Found
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        String resourceName = ex.getResourceName() == null ? "RESOURCE" : ex.getResourceName();
        String errorCode = "ERR_" + resourceName.toUpperCase() + "_NOT_FOUND";

        log.warn("Không tìm thấy tài nguyên: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiErrorResponse.of(
                        HttpStatus.NOT_FOUND,
                        errorCode,
                        ex.getMessage()
                ));
    }

    // 400 Validation
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiErrorResponse.FieldViolation> violations = ex.getBindingResult()
                .getAllErrors().stream()
                .map(error -> {
                    String field = error instanceof FieldError fe ? fe.getField() : error.getObjectName();
                    String message = error.getDefaultMessage();
                    return new ApiErrorResponse.FieldViolation(field, message);
                })
                .toList();

        log.warn("Xác thực dữ liệu thất bại: violations={}", violations.size());

        ApiErrorResponse response = ApiErrorResponse.of(
            HttpStatus.BAD_REQUEST,
            "ERR_VALIDATION_FAILED",
            "Dữ liệu đầu vào không hợp lệ."
        );
        response = response.withViolations(violations);
        return ResponseEntity.badRequest().body(response);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(ConstraintViolationException ex) {
        log.warn("Vi phạm ràng buộc: {}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.of(
                    HttpStatus.BAD_REQUEST,
                    "ERR_CONSTRAINT_VIOLATION",
                    ex.getMessage()
                ));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String paramName = ex.getName();
        String message = String.format("Tham số '%s' có giá trị không hợp lệ.", paramName);
        log.warn("Lỗi kiểu tham số: {}", message);
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.of(
                    HttpStatus.BAD_REQUEST,
                    "ERR_TYPE_MISMATCH",
                    message
                ));
    }

    // 400 Bad Request
    @ExceptionHandler({BadRequestException.class, IllegalArgumentException.class})
    public ResponseEntity<ApiErrorResponse> handleBadRequest(Exception ex) {
        log.warn("Yêu cầu không hợp lệ: {}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.of(
                    HttpStatus.BAD_REQUEST,
                    "ERR_BAD_REQUEST",
                    ex.getMessage()
                ));
    }

    // 409 Conflict
    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicateKey(DuplicateKeyException ex) {
        log.warn("Vi phạm unique key", ex);
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(ApiErrorResponse.of(
                HttpStatus.CONFLICT,
                "ERR_DUPLICATE_RESOURCE",
                "Thông tin nhập vào bị trùng lặp."
            ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex) {
        String sqlState = extractSqlState(ex);

        if (UNIQUE_VIOLATION_SQL_STATE.equals(sqlState)) {
            log.warn("Vi phạm unique với SQL state {}", sqlState);
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiErrorResponse.of(
                    HttpStatus.CONFLICT,
                    "ERR_DUPLICATE_RESOURCE",
                    "Thông tin nhập vào bị trùng lặp."
                ));
        }

        log.warn("Vi phạm toàn vẹn dữ liệu: sqlState={} message={}", sqlState, ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiErrorResponse.of(
                    HttpStatus.CONFLICT,
                    "ERR_DATA_INTEGRITY_VIOLATION",
                    "Lỗi toàn vẹn dữ liệu."
                ));
    }

    @ExceptionHandler(AuthException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthException(AuthException ex) {
        log.warn("Yêu cầu xác thực bị từ chối: errorCode={}", ex.getErrorCode());
        ResponseEntity.BodyBuilder response = ResponseEntity.status(ex.getStatus());
        if (ex.getRetryAfterSeconds() != null) {
            response.header(HttpHeaders.RETRY_AFTER, ex.getRetryAfterSeconds().toString());
        }
        return response.body(ApiErrorResponse.of(
                ex.getStatus(),
                ex.getErrorCode(),
                ex.getMessage()
        ));
    }

    // 401 Unauthorized
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthentication(AuthenticationException ex) {
        log.warn("Lỗi xác thực ngoài security filter chain: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiErrorResponse.of(
                HttpStatus.UNAUTHORIZED,
                "ERR_UNAUTHORIZED",
                "Cần đăng nhập để truy cập tài nguyên này."
            ));
    }

    // 403 Forbidden
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        log.warn("Từ chối truy cập ngoài security filter chain: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(ApiErrorResponse.of(
                HttpStatus.FORBIDDEN,
                "ERR_ACCESS_DENIED",
                "Không có quyền truy cập tài nguyên này."
            ));
    }

    // 500 Internal Server Error
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGeneral(Exception ex) {
        log.error("Lỗi chưa được xử lý", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiErrorResponse.of(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ERR_INTERNAL_SERVER_ERROR",
                        "Đã xảy ra lỗi nội bộ máy chủ."
                ));
    }

    private String extractSqlState(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof SQLException sqlException && sqlException.getSQLState() != null) {
                return sqlException.getSQLState();
            }

            current = current.getCause();
        }

        return null;
    }
}
