package com.shameel.shortly.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class Base62EncoderTest {

    private final Base62Encoder encoder = new Base62Encoder();

    @Test
    void shouldEncodeZero() {
        assertEquals("0", encoder.encode(0));
    }

    @Test
    void shouldEncodeOne() {
        assertEquals("1", encoder.encode(1));
    }

    @Test
    void shouldEncodeSixtyOne() {
        assertEquals("Z", encoder.encode(61));
    }

    @Test
    void shouldEncodeSixtyTwo() {
        assertEquals("10", encoder.encode(62));
    }

    @Test
    void shouldRejectNegativeNumbers() {
        assertThrows(
                IllegalArgumentException.class,
                () -> encoder.encode(-1));
    }
}