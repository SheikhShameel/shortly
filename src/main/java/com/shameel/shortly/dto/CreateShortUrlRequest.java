package com.shameel.shortly.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateShortUrlRequest(

                @NotBlank(message = "Long URL is required") @Size(max = 2048, message = "Long URL must be at most 2048 characters") String longUrl,

                @Size(min = 3, max = 20, message = "Alias must be between 3 and 20 characters") String customAlias,

                @Min(value = 1, message = "Expiry must be at least 1 day") @Max(value = 3650, message = "Expiry cannot be more than 3650 days") Integer expiresInDays

) {
}