package com.shameel.shortly.controller;

import com.shameel.shortly.dto.CreateShortUrlRequest;
import com.shameel.shortly.dto.CreateShortUrlResponse;
import com.shameel.shortly.service.ApiKeyService;
import com.shameel.shortly.service.ShortUrlService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
public class ShortUrlController {

    private final ShortUrlService shortUrlService;
    private final ApiKeyService apiKeyService;

    public ShortUrlController(
            ShortUrlService shortUrlService,
            ApiKeyService apiKeyService) {
        this.shortUrlService = shortUrlService;
        this.apiKeyService = apiKeyService;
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
    public ResponseEntity<String> createApiKey(
            @RequestParam String owner) {
        String key = apiKeyService.createApiKey(owner);
        return ResponseEntity.status(HttpStatus.CREATED).body(key);
    }

    @GetMapping("/{shortCode}")
    public ResponseEntity<Void> redirectToLongUrl(
            @PathVariable String shortCode) {
        String longUrl = shortUrlService.getLongUrl(shortCode);

        HttpHeaders headers = new HttpHeaders();
        headers.setLocation(URI.create(longUrl));

        return new ResponseEntity<>(headers, HttpStatus.FOUND);
    }
}