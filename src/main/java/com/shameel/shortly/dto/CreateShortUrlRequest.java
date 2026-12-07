package com.shameel.shortly.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateShortUrlRequest(

        @NotBlank(message = "Long URL is required") String longUrl

) {
}