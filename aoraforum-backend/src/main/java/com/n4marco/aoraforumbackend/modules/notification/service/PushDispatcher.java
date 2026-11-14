package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.integration.firebase.service.FcmSender;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import com.n4marco.aoraforumbackend.modules.notification.model.PushMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class PushDispatcher {

    private final NotificationRepository notifications;
    private final PushDeliveryService delivery;
    private final DeviceTokenService devices;
    private final FcmSender sender;

    @Scheduled(fixedDelay = 10000)
    public void dispatch() {
        for (var candidate : notifications.pushReady(Instant.now(), PageRequest.of(0, 50))) {
            PushMessage push = null;
            try {
                push = delivery.claim(candidate.getId());
                if (push == null) {
                    continue;
                }
                var recipients = devices.recipients(push.recipientId());
                boolean retry = sender.send(push, recipients);
                delivery.complete(push, !recipients.isEmpty(), retry);
            } catch (Exception failure) {
                log.warn("Chưa gửi được FCM cho thông báo {}, sẽ thử lại ({})", candidate.getId(), failure.getClass().getSimpleName());
                if (push != null) {
                    try {
                        delivery.complete(push, false, true);
                    } catch (RuntimeException concurrentUpdate) {
                        log.debug("Trạng thái gửi đã thay đổi cho thông báo {}", push.id());
                    }
                }
            }
        }
    }

    @Scheduled(fixedDelay = 3600000)
    public void cleanExpired() {
        delivery.cleanExpired();
    }
}
