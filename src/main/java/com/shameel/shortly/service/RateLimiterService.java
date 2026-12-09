package com.shameel.shortly.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.scripting.support.ResourceScriptSource;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RateLimiterService {

    private static final String PREFIX = "ratelimit:";

    private final RedisTemplate<String, String> redisTemplate;
    private final DefaultRedisScript<Long> tokenBucketScript;
    private final int capacity;
    private final double refillPerSecond;

    public RateLimiterService(
            RedisTemplate<String, String> redisTemplate,
            @Value("${app.ratelimit.capacity:10}") int capacity,
            @Value("${app.ratelimit.refill-per-minute:10}") int refillPerMinute) {
        this.redisTemplate = redisTemplate;
        this.capacity = capacity;
        this.refillPerSecond = refillPerMinute / 60.0;

        this.tokenBucketScript = new DefaultRedisScript<>();
        this.tokenBucketScript.setScriptSource(
                new ResourceScriptSource(new ClassPathResource("scripts/token_bucket.lua")));
        this.tokenBucketScript.setResultType(Long.class);
    }

    public boolean isAllowed(String apiKey) {
        Long result = redisTemplate.execute(
                tokenBucketScript,
                List.of(PREFIX + apiKey),
                String.valueOf(capacity),
                String.valueOf(refillPerSecond),
                String.valueOf(System.currentTimeMillis()),
                "1");
        return result != null && result == 1L;
    }
}