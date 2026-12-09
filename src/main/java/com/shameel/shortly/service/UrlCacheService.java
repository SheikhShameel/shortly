package com.shameel.shortly.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Optional;

@Service
public class UrlCacheService {

    private static final String KEY_PREFIX = "shorturl:";

    private final RedisTemplate<String, String> redisTemplate;
    private final long ttlHours;

    public UrlCacheService(
            RedisTemplate<String, String> redisTemplate,
            @Value("${app.cache.ttl-hours:24}") long ttlHours) {
        this.redisTemplate = redisTemplate;
        this.ttlHours = ttlHours;
    }

    public Optional<String> get(String shortCode) {
        String value = redisTemplate.opsForValue().get(key(shortCode));
        return Optional.ofNullable(value);
    }

    public void put(String shortCode, String longUrl) {
        redisTemplate.opsForValue()
                .set(key(shortCode), longUrl, Duration.ofHours(ttlHours));
    }

    public void put(String shortCode, String longUrl, Duration ttl) {
        if (ttl.isNegative() || ttl.isZero()) {
            return;
        }
        Duration finalTtl = ttl.compareTo(Duration.ofHours(ttlHours)) < 0
                ? ttl
                : Duration.ofHours(ttlHours);

        redisTemplate.opsForValue().set(key(shortCode), longUrl, finalTtl);
    }

    public void evict(String shortCode) {
        redisTemplate.delete(key(shortCode));
    }

    private String key(String shortCode) {
        return KEY_PREFIX + shortCode;
    }
}