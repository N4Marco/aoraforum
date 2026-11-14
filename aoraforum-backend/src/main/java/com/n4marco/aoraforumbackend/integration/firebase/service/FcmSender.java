package com.n4marco.aoraforumbackend.integration.firebase.service;

import com.google.firebase.messaging.AndroidConfig;
import com.google.firebase.messaging.AndroidNotification;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.MulticastMessage;
import com.google.firebase.messaging.Notification;
import com.n4marco.aoraforumbackend.modules.notification.model.FcmRecipient;
import com.n4marco.aoraforumbackend.modules.notification.model.PushMessage;
import com.n4marco.aoraforumbackend.modules.notification.service.DeviceTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FcmSender {

    private final FirebaseMessaging messaging;
    private final DeviceTokenService devices;

    public boolean send(PushMessage push, List<FcmRecipient> recipients) throws FirebaseMessagingException {
        boolean retry = false;
        for (int offset = 0; offset < recipients.size(); offset += 500) {
            var batch = recipients.subList(offset, Math.min(offset + 500, recipients.size()));
            String body = push.body().length() > 500 ? push.body().substring(0, 500) : push.body();
            var message = MulticastMessage.builder().addAllTokens(batch.stream().map(FcmRecipient::token).toList())
                    .setNotification(Notification.builder().setTitle(push.title()).setBody(body).build())
                    .putData("notificationId", push.id().toString()).putData("recipientId", push.recipientId().toString())
                    .putData("type", push.type()).putData("resourceId", push.id().toString())
                    .setAndroidConfig(AndroidConfig.builder().setPriority(AndroidConfig.Priority.HIGH)
                            .setNotification(AndroidNotification.builder().setChannelId("aora-notifications")
                                    .setTag(push.id().toString()).setSound("default").build()).build()).build();
            var result = messaging.sendEachForMulticast(message);
            for (int i = 0; i < result.getResponses().size(); i++) {
                var response = result.getResponses().get(i);
                if (!response.isSuccessful()) {
                    var code = response.getException().getMessagingErrorCode();
                    if (code == MessagingErrorCode.UNREGISTERED || code == MessagingErrorCode.SENDER_ID_MISMATCH) {
                        devices.invalidate(batch.get(i).id());
                    } else {
                        retry = true;
                    }
                }
            }
        }
        return retry;
    }
}
