package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.services.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class LoginRateLimiter {

    private static final String KEY_PREFIX = "auth:login-failure:account-ip:";
    private static final DefaultRedisScript<Long> RECORD_FAILURE_SCRIPT = new DefaultRedisScript<>("""
            local attempts = redis.call('INCR', KEYS[1])
            if attempts == 1 then
                redis.call('PEXPIRE', KEYS[1], ARGV[1])
            end
            return attempts
            """, Long.class);

    private final StringRedisTemplate redisTemplate;
    private final OpaqueTokenService opaqueTokenService;
    private final ApplicationProperties applicationProperties;

    /**
     * Chặn sớm yêu cầu nếu cặp email/IP đã đạt số lần đăng nhập sai cho phép.
     */
    public void assertAllowed(String normalizedEmail, String clientIp) {
        String key = buildKey(normalizedEmail, clientIp);
        try {
            if (getAttempts(key) >= applicationProperties.auth().maxLoginFailures()) {
                throw rateLimited(key);
            }
        } catch (DataAccessException exception) {
            log.warn("Login rate limiter is unavailable; allowing the authentication attempt");
        }
    }

    /**
     * Tăng bộ đếm lỗi bằng Lua để thao tác INCR và đặt TTL diễn ra nguyên tử trong Redis.
     */
    public void recordFailure(String normalizedEmail, String clientIp) {
        String key = buildKey(normalizedEmail, clientIp);
        try {
            Long attempts = redisTemplate.execute(
                    RECORD_FAILURE_SCRIPT,
                    List.of(key),
                    Long.toString(applicationProperties.auth().loginFailureWindowMs())
            );
            if (attempts != null && attempts >= applicationProperties.auth().maxLoginFailures()) {
                throw rateLimited(key);
            }
        } catch (DataAccessException exception) {
            log.warn("Login rate limiter is unavailable; failed attempt was not fully recorded");
        }
    }

    /**
     * Xóa bộ đếm của đúng cặp email/IP sau khi mật khẩu được xác thực thành công.
     */
    public void clear(String normalizedEmail, String clientIp) {
        try {
            redisTemplate.delete(buildKey(normalizedEmail, clientIp));
        } catch (DataAccessException exception) {
            log.warn("Login rate limiter is unavailable; successful-login counter was not cleared");
        }
    }

    private long getAttempts(String key) {
        String rawAttempts = redisTemplate.opsForValue().get(key);
        if (rawAttempts == null) {
            return 0L;
        }
        try {
            return Long.parseLong(rawAttempts);
        } catch (NumberFormatException exception) {
            log.warn("Ignoring malformed login rate-limit counter");
            return 0L;
        }
    }

    private String buildKey(String normalizedEmail, String clientIp) {
        String safeIp = clientIp == null || clientIp.isBlank() ? "unknown" : clientIp.trim();
        return KEY_PREFIX + opaqueTokenService.hash(normalizedEmail + "\u0000" + safeIp);
    }

    private AuthException rateLimited(String key) {
        long defaultTtl = Math.max(
                1L,
                Duration.ofMillis(applicationProperties.auth().loginFailureWindowMs()).toSeconds()
        );
        Long ttl = getTtlSafely(key);
        long retryAfter = ttl == null || ttl <= 0L ? defaultTtl : ttl;
        return new AuthException(
                HttpStatus.TOO_MANY_REQUESTS,
                "ERR_AUTH_LOGIN_RATE_LIMITED",
                "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.",
                retryAfter
        );
    }

    private Long getTtlSafely(String key) {
        try {
            return redisTemplate.getExpire(key, TimeUnit.SECONDS);
        } catch (DataAccessException exception) {
            log.warn("Login rate-limit TTL is unavailable; using the configured retry window");
            return null;
        }
    }
}
