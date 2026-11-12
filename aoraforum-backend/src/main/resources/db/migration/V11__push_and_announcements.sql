-- <V11> Overview:
-- 1. Bổ sung hàng gửi FCM cho thông báo mới, giữ thông báo cũ ở trạng thái bỏ qua.
-- 2. Lưu thông báo toàn hệ thống và lịch bảo trì dự kiến; không thay đổi hoạt động hệ thống.

ALTER TABLE notifications
    ADD COLUMN push_status VARCHAR(20) NOT NULL DEFAULT 'SKIPPED',
    ADD COLUMN push_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN push_available_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE notifications
    ALTER COLUMN push_status SET DEFAULT 'PENDING',
    ADD CONSTRAINT ck_notifications_push_status CHECK (push_status IN ('PENDING', 'SENDING', 'SENT', 'RETRY', 'FAILED', 'SKIPPED'));

CREATE INDEX idx_notifications_push_queue ON notifications (push_available_at, id)
    WHERE push_status IN ('PENDING', 'RETRY', 'SENDING');

CREATE TABLE system_announcements (
    id UUID PRIMARY KEY,
    author_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    body VARCHAR(4000) NOT NULL,
    kind VARCHAR(20) NOT NULL,
    publish_at TIMESTAMPTZ NOT NULL,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    audience_cutoff TIMESTAMPTZ,
    last_recipient_id UUID,
    recipient_count INTEGER NOT NULL DEFAULT 0,
    published_at TIMESTAMPTZ,
    related_id UUID REFERENCES system_announcements(id),
    cancel_reason VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    entity_version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_system_announcements_kind CHECK (kind IN ('GENERAL', 'MAINTENANCE')),
    CONSTRAINT ck_system_announcements_status CHECK (status IN ('SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'CANCELED')),
    CONSTRAINT ck_system_announcements_window CHECK (
        (kind = 'GENERAL' AND starts_at IS NULL AND ends_at IS NULL)
        OR (kind = 'MAINTENANCE' AND starts_at IS NOT NULL AND ends_at IS NOT NULL AND ends_at > starts_at AND starts_at >= publish_at)
    )
);

CREATE INDEX idx_system_announcements_queue ON system_announcements (publish_at, id);
