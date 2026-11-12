package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import com.n4marco.aoraforumbackend.core.repository.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostNotificationDispatcher {

    private final OutboxEventRepository events;
    private final PostNotificationWorker worker;

    @Scheduled(fixedDelay = 10000)
    public void dispatch() {
        for (OutboxEvent event : events.readyPostResults(Instant.now(), PageRequest.of(0, 50))) {
            try {
                worker.process(event.getId());
            } catch (RuntimeException failure) {
                log.warn("Chưa gửi được thông báo kết quả bài viết {}", event.getId());
                worker.failed(event.getId());
            }
        }
    }
}
