package com.shameel.shortly.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AnalyticsResponse(
        String shortCode,
        String longUrl,
        long totalClicks,
        Instant lastClicked,
        Instant createdAt) {
}