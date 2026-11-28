package com.n4marco.aoraforumbackend.modules.auth.service.otp;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.security.OpaqueTokenService;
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

@Slf4j
@Component
@RequiredArgsConstructor
public class OtpRateLimiter {

    private static final String EMAIL_PREFIX = "auth:otp:email:";
    private static final String IP_PREFIX = "auth:otp:ip:";
    private static final DefaultRedisScript<Long> INCREMENT_SCRIPT = new DefaultRedisScript<>("""
            local attempts = redis.call('INCR', KEYS[1])
            if attempts == 1 then
                redis.call('PEXPIRE', KEYS[1], ARGV[1])
            end
            return attempts
            """, Long.class);

    private final StringRedisTemplate redisTemplate;
    private final OpaqueTokenService opaqueTokenService;
    private final ApplicationProperties applicationProperties;

    // Giới hạn gửi OTP.
    public void recordSend(String normalizedEmail, String clientIp) {
        String emailKey = EMAIL_PREFIX + opaqueTokenService.hash(normalizedEmail);
        String safeIp = clientIp == null || clientIp.isBlank() ? "unknown" : clientIp.trim();
        String ipKey = IP_PREFIX + opaqueTokenService.hash(safeIp);

        try {
            long emailCount = increment(emailKey, applicationProperties.auth().otpEmailWindowMs());
            long ipCount = increment(ipKey, applicationProperties.auth().otpIpWindowMs());
            if (emailCount > applicationProperties.auth().maxOtpSendsPerEmail()
                    || ipCount > applicationProperties.auth().maxOtpSendsPerIp()) {
                throw rateLimited();
            }
        } catch (DataAccessException exception) {
            log.warn("OTP rate limiter is unavailable; allowing request without a complete counter");
        }
    }

    // Tăng bộ đếm gửi mã.
    private long increment(String key, long windowMs) {
        Long count = redisTemplate.execute(
                INCREMENT_SCRIPT,
                List.of(key),
                Long.toString(windowMs)
        );
        return count == null ? 0L : count;
    }

    // Trả lỗi gửi quá nhiều.
    private AuthException rateLimited() {
        long retryAfter = Math.max(
                1L,
                Duration.ofMillis(Math.max(
                        applicationProperties.auth().otpEmailWindowMs(),
                        applicationProperties.auth().otpIpWindowMs()
                )).toSeconds()
        );
        return new AuthException(
                HttpStatus.TOO_MANY_REQUESTS,
                "ERR_AUTH_OTP_RATE_LIMITED",
                "Bạn đã yêu cầu quá nhiều mã. Vui lòng chờ một lúc rồi thử lại.",
                retryAfter
        );
    }
}
