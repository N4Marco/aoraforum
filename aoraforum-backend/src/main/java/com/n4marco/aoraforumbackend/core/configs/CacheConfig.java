package com.n4marco.aoraforumbackend.core.configs;

import java.time.Duration;
import java.util.List;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.JacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;
import org.springframework.data.redis.serializer.RedisSerializer;

import com.n4marco.aoraforumbackend.core.exceptions.CustomCacheErrorHandler;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableCaching
@RequiredArgsConstructor
public class CacheConfig implements CachingConfigurer {

    private final ObjectMapper objectMapper;

    private static final Duration DEFAULT_TTL = Duration.ofHours(24);

    /**
     * Cache cho List<T>: dùng JacksonJsonRedisSerializer với explicit JavaType
     * để Jackson biết deserialize về đúng element type.
     */
    private <T> RedisCacheConfiguration listCacheConfig(Class<T> elementClass) {
        JavaType listType = objectMapper.getTypeFactory()
                .constructCollectionType(List.class, elementClass);
        JacksonJsonRedisSerializer<Object> serializer = new JacksonJsonRedisSerializer<>(objectMapper, listType);

        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(DEFAULT_TTL)
                .serializeKeysWith(SerializationPair.fromSerializer(RedisSerializer.string()))
                .serializeValuesWith(SerializationPair.fromSerializer(serializer));
    }

    /**
     * Cache cho single object phức tạp (không phải List).
     * Dùng khi default @class-based serializer không đủ (ví dụ record có nested generics).
     */
    private <T> RedisCacheConfiguration singleCacheConfig(Class<T> clazz) {
        JacksonJsonRedisSerializer<T> serializer = new JacksonJsonRedisSerializer<>(objectMapper, clazz);

        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(DEFAULT_TTL)
                .serializeKeysWith(SerializationPair.fromSerializer(RedisSerializer.string()))
                .serializeValuesWith(SerializationPair.fromSerializer(serializer));
    }

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        // Default: GenericJackson2JsonRedisSerializer (embed @class).
        // Dùng cho *:detail caches và bất kỳ cache nào chưa đăng ký tường minh.
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(DEFAULT_TTL)
                .serializeKeysWith(SerializationPair.fromSerializer(RedisSerializer.string()))
                .serializeValuesWith(SerializationPair.fromSerializer(RedisSerializer.json()));

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)

                // ── List caches: typed serializer, không có @class ──────────────
//                .withCacheConfiguration("characters:list",    listCacheConfig(CharacterSummaryDto.class))
//                .withCacheConfiguration("weapons:list",       listCacheConfig(WeaponSummaryDto.class))
//                .withCacheConfiguration("echoes:list",        listCacheConfig(EchoSummaryDto.class))
//                .withCacheConfiguration("sonatas:list",       listCacheConfig(SonataEffectSummaryDto.class))
//                .withCacheConfiguration("items:list",         listCacheConfig(ItemSummaryDto.class))
//                .withCacheConfiguration("codes:list",         listCacheConfig(CodeSummaryDto.class))
//                .withCacheConfiguration("game-versions:list", listCacheConfig(GameVersionSummaryDto.class))

                // ── Single-object caches cần typed serializer ──────────────────
//                SearchResultsResponse là record có nested List → cần typed serializer
//                .withCacheConfiguration("search:popular",     singleCacheConfig(SearchResultsResponse.class))

                // Các *:detail caches (characters:detail, weapons:detail, ...)
                // → fall through về defaultConfig (GenericJackson2JsonRedisSerializer + @class)
                .build();
    }

    @Bean
    @Override
    public CacheErrorHandler errorHandler() {
        return new CustomCacheErrorHandler();
    }
}
