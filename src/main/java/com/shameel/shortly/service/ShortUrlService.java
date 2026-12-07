package com.shameel.shortly.service;

import com.shameel.shortly.dto.CreateShortUrlResponse;
import com.shameel.shortly.entity.ShortUrl;
import com.shameel.shortly.repository.ShortUrlRepository;
import com.shameel.shortly.util.Base62Encoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShortUrlService {

    private final ShortUrlRepository repository;
    private final Base62Encoder base62Encoder;
    private final String baseUrl;

    public ShortUrlService(
            ShortUrlRepository repository,
            Base62Encoder base62Encoder,
            @Value("${app.base-url:http://localhost:8080}") String baseUrl) {
        this.repository = repository;
        this.base62Encoder = base62Encoder;
        this.baseUrl = baseUrl;
    }

    @Transactional
    public CreateShortUrlResponse createShortUrl(String longUrl) {
        ShortUrl entity = new ShortUrl(longUrl);

        entity = repository.saveAndFlush(entity);

        String shortCode = base62Encoder.encode(entity.getId());
        entity.setShortCode(shortCode);

        return new CreateShortUrlResponse(
                shortCode,
                baseUrl + "/" + shortCode,
                entity.getLongUrl(),
                entity.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public String getLongUrl(String shortCode) {
        return repository.findByShortCode(shortCode)
                .map(ShortUrl::getLongUrl)
                .orElseThrow(() -> new IllegalArgumentException("Short URL not found"));
    }
}