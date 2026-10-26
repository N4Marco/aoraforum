package com.n4marco.aoraforumbackend.core.exceptions;

import org.springframework.cache.Cache;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.data.redis.serializer.SerializationException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public class CustomCacheErrorHandler implements CacheErrorHandler {

    @Override
    public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
        if (exception instanceof SerializationException) {
            log.warn("Cache value sai cấu trúc. Xóa key '{}' khỏi cache '{}'", key, cache.getName(), exception);
            cache.evict(key);
            return;
        }

        log.error("Lỗi GET cache tại cache='{}' key='{}'", cache.getName(), key, exception);
    }

    @Override
    public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
        log.error("Lỗi PUT cache tại cache='{}' key='{}'", cache.getName(), key, exception);
    }

    @Override
    public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
        log.error("Lỗi EVICT cache tại cache='{}' key='{}'", cache.getName(), key, exception);
    }

    @Override
    public void handleCacheClearError(RuntimeException exception, Cache cache) {
        log.error("Lỗi CLEAR cache tại cache='{}'", cache.getName(), exception);
    }
}