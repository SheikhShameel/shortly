package com.shameel.shortly.service;

import com.shameel.shortly.event.ClickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
public class ClickEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(ClickEventPublisher.class);

    private final KafkaTemplate<String, ClickEvent> kafkaTemplate;
    private final String topic;

    public ClickEventPublisher(
            KafkaTemplate<String, ClickEvent> kafkaTemplate,
            @Value("${app.kafka.topic.clicks:url-clicks}") String topic) {
        this.kafkaTemplate = kafkaTemplate;
        this.topic = topic;
    }

    public void publish(ClickEvent event) {
        try {
            kafkaTemplate.send(topic, event.shortCode(), event)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.warn("Failed to publish click event for {}: {}",
                                    event.shortCode(), ex.getMessage());
                        }
                    });
        } catch (Exception ex) {
            log.warn("Click event publishing skipped: {}", ex.getMessage());
        }
    }
}