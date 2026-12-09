package com.shameel.shortly.service;

import com.shameel.shortly.entity.ApiKey;
import com.shameel.shortly.exception.InvalidApiKeyException;
import com.shameel.shortly.exception.RateLimitExceededException;
import com.shameel.shortly.repository.ApiKeyRepository;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;

@Service
public class ApiKeyService {

    private final ApiKeyRepository repository;
    private final RateLimiterService rateLimiter;

    public ApiKeyService(
            ApiKeyRepository repository,
            RateLimiterService rateLimiter) {
        this.repository = repository;
        this.rateLimiter = rateLimiter;
    }

    public String createApiKey(String owner) {
        String keyValue = generateKey();
        ApiKey apiKey = new ApiKey(keyValue, owner);
        repository.save(apiKey);
        return keyValue;
    }

    public void validate(String keyValue) {
        if (keyValue == null || keyValue.isBlank()) {
            throw new InvalidApiKeyException();
        }

        ApiKey apiKey = repository
                .findByKeyValueAndActiveTrue(keyValue)
                .orElseThrow(InvalidApiKeyException::new);

        if (!rateLimiter.isAllowed(apiKey.getKeyValue())) {
            throw new RateLimitExceededException();
        }
    }

    private String generateKey() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}