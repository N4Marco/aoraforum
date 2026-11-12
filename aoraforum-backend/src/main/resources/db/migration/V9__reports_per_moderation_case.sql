-- <V9> Overview:
-- 1. Cho phép báo cáo lại sau khi đợt xử lý trước đã đóng.
-- 2. Mỗi tài khoản chỉ có một báo cáo trong cùng một đợt xử lý.

ALTER TABLE reports
    DROP CONSTRAINT uq_reports_reporter_target;

ALTER TABLE reports
    ADD CONSTRAINT uq_reports_reporter_case UNIQUE (reporter_id, moderation_case_id);
