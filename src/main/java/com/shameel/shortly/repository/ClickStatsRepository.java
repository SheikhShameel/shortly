package com.shameel.shortly.repository;

import com.shameel.shortly.entity.ClickStats;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

public interface ClickStatsRepository extends JpaRepository<ClickStats, String> {

    @Modifying
    @Transactional
    @Query(value = """
            INSERT INTO click_stats (short_code, total_clicks, last_clicked)
            VALUES (:shortCode, 1, :clickedAt)
            ON CONFLICT (short_code)
            DO UPDATE SET
                total_clicks = click_stats.total_clicks + 1,
                last_clicked = :clickedAt
            """, nativeQuery = true)
    void recordClick(@Param("shortCode") String shortCode,
            @Param("clickedAt") Instant clickedAt);
}