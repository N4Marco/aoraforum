package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.modules.notification.repository.SystemAnnouncementRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class AnnouncementScheduler {

    private final SystemAnnouncementRepository announcements;
    private final AnnouncementPublisher publisher;

    @Scheduled(fixedDelay = 5000)
    public void publishDue() {
        for (var value : announcements.due(Instant.now(), PageRequest.of(0, 10))) {
            try {
                publisher.publish(value.getId());
            } catch (RuntimeException failure) {
                log.warn("Chưa phát hành được thông báo {}, sẽ thử lại ({})", value.getId(), failure.getClass().getSimpleName());
            }
        }
    }
}
