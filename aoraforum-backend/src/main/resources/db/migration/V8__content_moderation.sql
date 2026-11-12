-- <V8> Overview:
-- 1. Phát hiện xung đột khi xử lý bình luận và bảo toàn kết quả kiểm duyệt.
-- 2. Tăng tốc kiểm tra giới hạn báo cáo theo tài khoản.
-- 3. Lưu tín hiệu tự động và phát hiện xử lý trùng khi hoàn tác hình phạt.

ALTER TABLE comments
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

CREATE INDEX idx_reports_reporter_time ON reports (reporter_id, submitted_at DESC);

ALTER TABLE moderation_cases
    ADD COLUMN automatic_signal BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN signal_vote_count BIGINT NOT NULL DEFAULT 0;

ALTER TABLE moderation_actions
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE account_restrictions
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;
