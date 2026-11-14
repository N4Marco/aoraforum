package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.model.NotificationText;
import org.springframework.stereotype.Component;

@Component
public class NotificationTextFormatter {

    public NotificationText format(Notification notification) {
        var payload = notification.getPayload();
        return switch (notification.getType()) {
            case "POST_REVIEW_RESULT" -> new NotificationText(Boolean.TRUE.equals(payload.get("approved"))
                    ? "Bài viết đã được duyệt" : "Bài viết bị từ chối", String.valueOf(payload.getOrDefault("title", "Bài viết của bạn")));
            case "MODERATION_ACTION" -> new NotificationText("Quyết định kiểm duyệt", "Mở ứng dụng để xem quyết định và gửi giải trình.");
            case "APPEAL_RESULT" -> new NotificationText("Kết quả khiếu nại", "Đơn khiếu nại của bạn đã được xem xét.");
            case "PERMISSION_CHANGED" -> new NotificationText("Quyền tài khoản đã thay đổi", "Đăng nhập lại để nhận quyền mới.");
            case "SECURITY_EVENT" -> new NotificationText(String.valueOf(payload.getOrDefault("title", "Hoạt động bảo mật tài khoản")),
                    String.valueOf(payload.getOrDefault("body", "Mở ứng dụng để kiểm tra hoạt động đăng nhập.")));
            default -> new NotificationText(String.valueOf(payload.getOrDefault("title", "Thông báo Aora Forum")),
                    String.valueOf(payload.getOrDefault("body", payload.getOrDefault("reason", "Bạn có thông báo mới."))));
        };
    }
}
