-- <V6> Overview:
-- 1. Bảo vệ xử lý sự kiện thông báo khi nhiều worker cùng đọc một sự kiện.
-- 2. Lưu trạng thái trước khi xóa và mốc purge để khôi phục trong thời hạn lưu giữ.
-- 3. Giữ tài nguyên bài viết khi có yêu cầu bảo toàn dữ liệu chưa được giải phóng.

ALTER TABLE outbox_events
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE notifications
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

CREATE INDEX idx_notifications_post ON notifications ((payload->>'postId'));

ALTER TABLE posts
    ADD COLUMN deleted_from_status VARCHAR(30),
    ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN purged_at TIMESTAMPTZ;

CREATE INDEX idx_posts_pending_purge ON posts (id)
    WHERE publication_status = 'DELETED' AND purged_at IS NULL;

CREATE INDEX idx_content_items_deleted ON content_items (deleted_at)
    WHERE deleted_at IS NOT NULL;

UPDATE posts
SET deleted_from_status = CASE
    WHEN published_revision_id IS NOT NULL AND locked_at IS NOT NULL THEN 'LOCKED'
    WHEN published_revision_id IS NOT NULL THEN 'PUBLISHED'
    WHEN EXISTS (SELECT 1 FROM post_revisions r WHERE r.id = pending_revision_id AND r.status = 'REJECTED') THEN 'REJECTED'
    ELSE 'DRAFT'
END,
deleted_by = (SELECT a.actor_id FROM audit_logs a
    WHERE a.target_id = posts.id AND a.target_type = 'POST' AND a.action = 'post:delete'
    ORDER BY a.occurred_at DESC, a.id DESC LIMIT 1)
WHERE publication_status = 'DELETED';

CREATE TABLE post_retention_holds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE RESTRICT,
    reason VARCHAR(1000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ,
    released_at TIMESTAMPTZ,
    CONSTRAINT ck_post_retention_holds_reason CHECK (btrim(reason) <> ''),
    CONSTRAINT ck_post_retention_holds_period CHECK (expires_at IS NULL OR expires_at > created_at)
);

CREATE INDEX idx_post_retention_holds_active ON post_retention_holds (post_id)
    WHERE released_at IS NULL;

