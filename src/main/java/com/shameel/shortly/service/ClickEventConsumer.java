package com.shameel.shortly.service;

import com.shameel.shortly.event.ClickEvent;
import com.shameel.shortly.repository.ClickStatsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
public class ClickEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(ClickEventConsumer.class);

    private final ClickStatsRepository repository;

    public ClickEventConsumer(ClickStatsRepository repository) {
        this.repository = repository;
    }

    @KafkaListener(topics = "${app.kafka.topic.clicks:url-clicks}", groupId = "${spring.kafka.consumer.group-id:shortly-analytics}")
    public void consume(ClickEvent event) {
        repository.recordClick(event.shortCode(), event.clickedAt());
        log.debug("Recorded click for {}", event.shortCode());
    }
}