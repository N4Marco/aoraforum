package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostQuotaService {

    private static final DefaultRedisScript<Long> RESERVE = new DefaultRedisScript<>("""
            redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
            if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then return 0 end
            redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
            redis.call('PEXPIRE', KEYS[1], 90000000)
            return 1
            """, Long.class);

    private final StringRedisTemplate redis;

    public void reserve(UUID actor, Integer limit) {
        if (limit == null) {
            return;
        }

        String key = "content:post-quota:" + actor;
        String reservation = UUID.randomUUID().toString();
        Instant now = Instant.now();
        Long accepted;

        try {
            accepted = redis.execute(RESERVE, List.of(key),
                    Long.toString(now.minus(Duration.ofHours(24)).toEpochMilli()),
                    limit.toString(), Long.toString(now.toEpochMilli()), reservation);
        } catch (RuntimeException exception) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "ERR_POST_QUOTA_UNAVAILABLE",
                    "Chưa thể kiểm tra giới hạn đăng bài. Vui lòng thử lại.");
        }

        if (!Long.valueOf(1).equals(accepted)) {
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS, "ERR_POST_QUOTA",
                    "Bạn đã đạt giới hạn đăng bài trong 24 giờ của cấp độ hiện tại.");
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) {
                    return;
                }

                try {
                    redis.opsForZSet().remove(key, reservation);
                } catch (RuntimeException exception) {
                    log.warn("Chưa thể hoàn lại quota bài viết thất bại");
                }
            }
        });
    }
}
