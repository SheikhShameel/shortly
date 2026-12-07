package com.shameel.shortly.dto;

import java.time.Instant;

public record CreateShortUrlResponse(
        String shortCode,
        String shortUrl,
        String longUrl,
        Instant createdAt) {
}