package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class PasswordChangeRateLimiter {

    private static final String KEY_PREFIX = "auth:password-change-failure:";

    private final StringRedisTemplate redisTemplate;
    private final ApplicationProperties applicationProperties;

    public void assertAllowed(String userId) {
        try {
            String raw = redisTemplate.opsForValue().get(KEY_PREFIX + userId);
            int failures = raw == null ? 0 : Integer.parseInt(raw);
            if (failures >= applicationProperties.auth().maxPasswordChangeFailures()) {
                throw locked();
            }
        } catch (NumberFormatException exception) {
            redisTemplate.delete(KEY_PREFIX + userId);
        } catch (DataAccessException exception) {
            log.warn("Password-change rate limiter is unavailable");
        }
    }

    public void recordFailure(String userId) {
        String key = KEY_PREFIX + userId;
        try {
            Long failures = redisTemplate.opsForValue().increment(key);
            if (failures != null && failures == 1L) {
                redisTemplate.expire(
                        key,
                        applicationProperties.auth().passwordChangeLockMs(),
                        TimeUnit.MILLISECONDS
                );
            }
            if (failures != null
                    && failures >= applicationProperties.auth().maxPasswordChangeFailures()) {
                throw locked();
            }
        } catch (DataAccessException exception) {
            log.warn("Password-change failure could not be recorded");
        }
    }

    public void clear(String userId) {
        try {
            redisTemplate.delete(KEY_PREFIX + userId);
        } catch (DataAccessException exception) {
            log.warn("Password-change failure counter could not be cleared");
        }
    }

    private AuthException locked() {
        return new AuthException(
                HttpStatus.TOO_MANY_REQUESTS,
                "ERR_AUTH_PASSWORD_CHANGE_LOCKED",
                "Tính năng đổi mật khẩu tạm thời bị khóa. Vui lòng thử lại sau.",
                Duration.ofMillis(applicationProperties.auth().passwordChangeLockMs()).toSeconds()
        );
    }
}
