package com.n4marco.aoraforumbackend.core.exception;

import com.n4marco.aoraforumbackend.core.dto.ApiErrorResponse;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.sql.SQLException;
import java.time.Instant;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final String UNIQUE_VIOLATION_SQL_STATE = "23505";

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ResponseEntity<ApiErrorResponse> handleConcurrentEdit(Exception ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiErrorResponse.from(
                        HttpStatus.CONFLICT,
                        "ERR_POST_VERSION",
                        "Nội dung đã thay đổi ở một phiên khác. Hãy tải bản mới trước khi lưu.",
                        Instant.now()
                ));
    }

    // 404 Not Found
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        String resourceName = ex.getResourceName() == null ? "RESOURCE" : ex.getResourceName();
        String errorCode = "ERR_" + resourceName.toUpperCase() + "_NOT_FOUND";

        log.warn("Không tìm thấy tài nguyên: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiErrorResponse.from(
                        HttpStatus.NOT_FOUND,
                        errorCode,
                        "Không tìm thấy nội dung bạn yêu cầu.",
                        Instant.now()
                ));
    }

    // 400 Validation
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        log.warn("Xác thực dữ liệu thất bại: violations={}", ex.getErrorCount());

        return ResponseEntity.badRequest().body(ApiErrorResponse.from(
                HttpStatus.BAD_REQUEST,
                "ERR_VALIDATION_FAILED",
                "Một số thông tin chưa hợp lệ. Vui lòng kiểm tra và thử lại.",
                Instant.now()
        ));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(ConstraintViolationException ex) {
        log.warn("Vi phạm ràng buộc: {}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.from(
                    HttpStatus.BAD_REQUEST,
                    "ERR_CONSTRAINT_VIOLATION",
                    "Thông tin chưa hợp lệ. Vui lòng kiểm tra và thử lại.",
                    Instant.now()
                ));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("Sai kiểu tham số: name={}", ex.getName());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.from(
                    HttpStatus.BAD_REQUEST,
                    "ERR_TYPE_MISMATCH",
                    "Thông tin chưa hợp lệ. Vui lòng kiểm tra và thử lại.",
                    Instant.now()
                ));
    }

    // 400 Bad Request
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleMalformedJson() {
        return ResponseEntity.badRequest().body(ApiErrorResponse.from(
                HttpStatus.BAD_REQUEST, "ERR_INVALID_BODY", "Dữ liệu gửi lên không hợp lệ.", Instant.now()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiErrorResponse> handleLargeUpload() {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(ApiErrorResponse.from(
                HttpStatus.PAYLOAD_TOO_LARGE, "ERR_MEDIA_TOO_LARGE", "File vượt quá dung lượng cho phép.", Instant.now()));
    }

    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ApiErrorResponse> handleBadRequest(BadRequestException ex) {
        log.warn("Yêu cầu không hợp lệ: {}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.from(
                    HttpStatus.BAD_REQUEST,
                    "ERR_BAD_REQUEST",
                    "Không thể xử lý yêu cầu. Vui lòng kiểm tra và thử lại.",
                    Instant.now()
                ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Dữ liệu yêu cầu không hợp lệ: {}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ApiErrorResponse.from(
                    HttpStatus.BAD_REQUEST,
                    "ERR_BAD_REQUEST",
                    "Thông tin chưa hợp lệ. Vui lòng kiểm tra và thử lại.",
                    Instant.now()
                ));
    }

    // 409 Conflict
    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicateKey(DuplicateKeyException ex) {
        log.warn("Vi phạm unique key", ex);
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(ApiErrorResponse.from(
                HttpStatus.CONFLICT,
                "ERR_DUPLICATE_RESOURCE",
                "Thông tin này đã tồn tại. Vui lòng sử dụng thông tin khác.",
                Instant.now()
            ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex) {
        String sqlState = extractSqlState(ex);

        if (UNIQUE_VIOLATION_SQL_STATE.equals(sqlState)) {
            log.warn("Vi phạm unique với SQL state {}", sqlState);
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiErrorResponse.from(
                    HttpStatus.CONFLICT,
                    "ERR_DUPLICATE_RESOURCE",
                    "Thông tin này đã tồn tại. Vui lòng sử dụng thông tin khác.",
                    Instant.now()
                ));
        }

        log.warn("Vi phạm toàn vẹn dữ liệu: sqlState={} message={}", sqlState, ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiErrorResponse.from(
                    HttpStatus.CONFLICT,
                    "ERR_DATA_INTEGRITY_VIOLATION",
                    "Không thể lưu thay đổi do thông tin đang xung đột. Vui lòng thử lại.",
                    Instant.now()
                ));
    }

    @ExceptionHandler(AuthException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthException(AuthException ex) {
        log.warn("Yêu cầu xác thực bị từ chối: errorCode={}", ex.getErrorCode());
        ResponseEntity.BodyBuilder response = ResponseEntity.status(ex.getStatus());
        if (ex.getRetryAfterSeconds() != null) {
            response.header(HttpHeaders.RETRY_AFTER, ex.getRetryAfterSeconds().toString());
        }
        return response.body(ApiErrorResponse.from(
                ex.getStatus(),
                ex.getErrorCode(),
                ex.getMessage(),
                Instant.now()
        ));
    }

    // 401 Unauthorized
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthentication(AuthenticationException ex) {
        log.warn("Lỗi xác thực ngoài security filter chain: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiErrorResponse.from(
                HttpStatus.UNAUTHORIZED,
                "ERR_UNAUTHORIZED",
                "Cần đăng nhập để truy cập tài nguyên này.",
                Instant.now()
            ));
    }

    // 403 Forbidden
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        log.warn("Từ chối truy cập ngoài security filter chain: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(ApiErrorResponse.from(
                HttpStatus.FORBIDDEN,
                "ERR_ACCESS_DENIED",
                "Không có quyền truy cập tài nguyên này.",
                Instant.now()
            ));
    }

    // 500 Internal Server Error
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGeneral(Exception ex) {
        log.error("Lỗi chưa được xử lý", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiErrorResponse.from(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ERR_INTERNAL_SERVER_ERROR",
                        "Hệ thống đang gặp sự cố. Vui lòng thử lại sau.",
                        Instant.now()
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
