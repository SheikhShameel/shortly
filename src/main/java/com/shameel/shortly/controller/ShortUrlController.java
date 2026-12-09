package com.shameel.shortly.controller;

import com.shameel.shortly.dto.AnalyticsResponse;
import com.shameel.shortly.dto.CreateShortUrlRequest;
import com.shameel.shortly.dto.CreateShortUrlResponse;
import com.shameel.shortly.event.ClickEvent;
import com.shameel.shortly.service.ApiKeyService;
import com.shameel.shortly.service.ClickEventPublisher;
import com.shameel.shortly.service.ShortUrlService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.Instant;

@RestController
public class ShortUrlController {

    private final ShortUrlService shortUrlService;
    private final ApiKeyService apiKeyService;
    private final ClickEventPublisher clickEventPublisher;

    public ShortUrlController(
            ShortUrlService shortUrlService,
            ApiKeyService apiKeyService,
            ClickEventPublisher clickEventPublisher) {
        this.shortUrlService = shortUrlService;
        this.apiKeyService = apiKeyService;
        this.clickEventPublisher = clickEventPublisher;
    }

    @PostMapping("/api/v1/urls")
    public ResponseEntity<CreateShortUrlResponse> createShortUrl(
            @RequestHeader(value = "X-API-Key", required = false) String apiKey,
            @Valid @RequestBody CreateShortUrlRequest request) {
        apiKeyService.validate(apiKey);

        CreateShortUrlResponse response = shortUrlService.createShortUrl(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/api/v1/keys")
    public ResponseEntity<String> createApiKey(@RequestParam String owner) {
        String key = apiKeyService.createApiKey(owner);
        return ResponseEntity.status(HttpStatus.CREATED).body(key);
    }

    @GetMapping("/api/v1/analytics/{shortCode}")
    public ResponseEntity<AnalyticsResponse> getAnalytics(
            @RequestHeader(value = "X-API-Key", required = false) String apiKey,
            @PathVariable String shortCode) {
        apiKeyService.validate(apiKey);
        return ResponseEntity.ok(shortUrlService.getAnalytics(shortCode));
    }

    @GetMapping("/{shortCode}")
    public ResponseEntity<Void> redirectToLongUrl(
            @PathVariable String shortCode,
            HttpServletRequest request) {
        String longUrl = shortUrlService.getLongUrl(shortCode);

        clickEventPublisher.publish(new ClickEvent(
                shortCode,
                Instant.now(),
                request.getHeader("Referer"),
                request.getHeader("User-Agent"),
                request.getRemoteAddr()));

        HttpHeaders headers = new HttpHeaders();
        headers.setLocation(URI.create(longUrl));

        return new ResponseEntity<>(headers, HttpStatus.FOUND);
    }
}