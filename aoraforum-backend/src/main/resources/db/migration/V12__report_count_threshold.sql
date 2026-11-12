-- <V12> Overview:
-- 1. Bổ sung ngưỡng số lượt báo cáo sau khi loại bỏ trọng số theo uy tín.
-- 2. Dùng chung cấu hình cho trang quản trị và hàng chờ vi phạm.

INSERT INTO system_configs (key, value)
VALUES ('moderation.report_count_threshold', '{"value":50}'::JSONB)
ON CONFLICT (key) DO NOTHING;
