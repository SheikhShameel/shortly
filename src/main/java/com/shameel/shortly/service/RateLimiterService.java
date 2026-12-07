package com.shameel.shortly.service;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class RateLimiterService {

    private static final String PREFIX = "ratelimit:";
    private static final int MAX_REQUESTS = 10;
    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final RedisTemplate<String, String> redisTemplate;

    public RateLimiterService(RedisTemplate<String, String> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public boolean isAllowed(String apiKey) {
        String redisKey = PREFIX + apiKey;

        Long count = redisTemplate.opsForValue().increment(redisKey);

        if (count == null) {
            return false;
        }

        if (count == 1) {
            redisTemplate.expire(redisKey, WINDOW);
        }

        return count <= MAX_REQUESTS;
    }
}