package com.shameel.shortly.exception;

public class RateLimitExceededException extends RuntimeException {

    public RateLimitExceededException() {
        super("Rate limit exceeded. Try again in a minute.");
    }
}