package com.shameel.shortly.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "click_stats")
public class ClickStats {

    @Id
    @Column(name = "short_code", length = 64)
    private String shortCode;

    @Column(name = "total_clicks", nullable = false)
    private long totalClicks;

    @Column(name = "last_clicked")
    private Instant lastClicked;

    protected ClickStats() {
    }

    public String getShortCode() {
        return shortCode;
    }

    public long getTotalClicks() {
        return totalClicks;
    }

    public Instant getLastClicked() {
        return lastClicked;
    }
}