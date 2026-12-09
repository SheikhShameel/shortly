package com.shameel.shortly.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record CreateShortUrlResponse(
                String shortCode,
                String shortUrl,
                String longUrl,
                Instant createdAt,
                Instant expiresAt) {
}