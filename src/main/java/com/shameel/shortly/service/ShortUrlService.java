package com.shameel.shortly.service;

import com.shameel.shortly.dto.CreateShortUrlRequest;
import com.shameel.shortly.dto.CreateShortUrlResponse;
import com.shameel.shortly.entity.ShortUrl;
import com.shameel.shortly.exception.AliasAlreadyExistsException;
import com.shameel.shortly.exception.InvalidUrlException;
import com.shameel.shortly.exception.ShortUrlNotFoundException;
import com.shameel.shortly.repository.ShortUrlRepository;
import com.shameel.shortly.util.Base62Encoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.shameel.shortly.dto.AnalyticsResponse;
import com.shameel.shortly.repository.ClickStatsRepository;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class ShortUrlService {

    private static final Pattern ALIAS_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]+$");

    private static final Set<String> RESERVED_ALIASES = Set.of("api", "hello", "admin", "login", "actuator", "static",
            "health");
    private final ShortUrlRepository repository;
    private final ClickStatsRepository clickStatsRepository;
    private final Base62Encoder base62Encoder;
    private final UrlCacheService cache;
    private final String baseUrl;

    public ShortUrlService(
            ShortUrlRepository repository,
            ClickStatsRepository clickStatsRepository,
            Base62Encoder base62Encoder,
            UrlCacheService cache,
            @Value("${app.base-url:http://localhost:8080}") String baseUrl) {
        this.repository = repository;
        this.clickStatsRepository = clickStatsRepository;
        this.base62Encoder = base62Encoder;
        this.cache = cache;
        this.baseUrl = baseUrl;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse getAnalytics(String shortCode) {
        ShortUrl entity = repository.findByShortCode(shortCode)
                .orElseThrow(() -> new ShortUrlNotFoundException(shortCode));

        return clickStatsRepository.findById(shortCode)
                .map(stats -> new AnalyticsResponse(
                        shortCode,
                        entity.getLongUrl(),
                        stats.getTotalClicks(),
                        stats.getLastClicked(),
                        entity.getCreatedAt()))
                .orElseGet(() -> new AnalyticsResponse(
                        shortCode,
                        entity.getLongUrl(),
                        0L,
                        null,
                        entity.getCreatedAt()));
    }

    @Transactional
    public CreateShortUrlResponse createShortUrl(CreateShortUrlRequest request) {
        String cleanUrl = request.longUrl().trim();
        validateUrl(cleanUrl);

        Instant expiresAt = resolveExpiry(request.expiresInDays());
        String alias = normaliseAlias(request.customAlias());

        if (alias != null) {
            return createWithAlias(cleanUrl, alias, expiresAt);
        }
        return createWithGeneratedCode(cleanUrl, expiresAt);
    }

    private CreateShortUrlResponse createWithAlias(
            String longUrl, String alias, Instant expiresAt) {

        validateAlias(alias);

        if (repository.existsByShortCode(alias)) {
            throw new AliasAlreadyExistsException(alias);
        }

        ShortUrl entity = new ShortUrl(longUrl, expiresAt, true);
        entity.setShortCode(alias);

        try {
            entity = repository.saveAndFlush(entity);
        } catch (DataIntegrityViolationException e) {
            throw new AliasAlreadyExistsException(alias);
        }

        return toResponse(entity);
    }

    private CreateShortUrlResponse createWithGeneratedCode(
            String longUrl, Instant expiresAt) {

        ShortUrl entity = new ShortUrl(longUrl, expiresAt, false);
        entity = repository.saveAndFlush(entity);

        entity.setShortCode(base62Encoder.encode(entity.getId()));

        return toResponse(entity);
    }

    @Transactional(readOnly = true)
    public String getLongUrl(String shortCode) {
        Optional<String> cached = cache.get(shortCode);
        if (cached.isPresent()) {
            return cached.get();
        }

        ShortUrl entity = repository.findByShortCode(shortCode)
                .orElseThrow(() -> new ShortUrlNotFoundException(shortCode));

        if (entity.isExpired()) {
            cache.evict(shortCode);
            throw new ShortUrlNotFoundException(shortCode);
        }

        cacheEntity(entity);

        return entity.getLongUrl();
    }

    private void cacheEntity(ShortUrl entity) {
        if (entity.getExpiresAt() == null) {
            cache.put(entity.getShortCode(), entity.getLongUrl());
        } else {
            Duration untilExpiry = Duration.between(Instant.now(), entity.getExpiresAt());
            cache.put(entity.getShortCode(), entity.getLongUrl(), untilExpiry);
        }
    }

    private CreateShortUrlResponse toResponse(ShortUrl entity) {
        return new CreateShortUrlResponse(
                entity.getShortCode(),
                baseUrl + "/" + entity.getShortCode(),
                entity.getLongUrl(),
                entity.getCreatedAt(),
                entity.getExpiresAt());
    }

    private Instant resolveExpiry(Integer expiresInDays) {
        if (expiresInDays == null) {
            return null;
        }
        return Instant.now().plus(expiresInDays, ChronoUnit.DAYS);
    }

    private String normaliseAlias(String alias) {
        if (alias == null || alias.isBlank()) {
            return null;
        }
        return alias.trim();
    }

    private void validateAlias(String alias) {
        if (!ALIAS_PATTERN.matcher(alias).matches()) {
            throw new InvalidUrlException(
                    "Alias may only contain letters, numbers, hyphens and underscores");
        }
        if (RESERVED_ALIASES.contains(alias.toLowerCase())) {
            throw new InvalidUrlException("Alias '" + alias + "' is reserved");
        }
    }

    private void validateUrl(String url) {
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme();

            boolean isHttp = "http".equalsIgnoreCase(scheme)
                    || "https".equalsIgnoreCase(scheme);

            if (!isHttp || uri.getHost() == null) {
                throw new InvalidUrlException(
                        "URL must start with http:// or https:// and have a valid domain");
            }
        } catch (URISyntaxException e) {
            throw new InvalidUrlException("URL format is invalid");
        }
    }
}