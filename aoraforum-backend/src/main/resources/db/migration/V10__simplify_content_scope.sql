-- <V10> Overview:
-- 1. Báo cáo không còn tính trọng số theo level; giữ cột cũ để bảo toàn dữ liệu lịch sử.
-- 2. Ngừng sử dụng cấu hình uy tín, Trending và ngưỡng trọng số báo cáo.

ALTER TABLE reports
    ALTER COLUMN weight_snapshot SET DEFAULT 1;

DELETE FROM system_configs
WHERE key IN ('reputation.vote_thresholds', 'feed.trending', 'moderation.report_weight_threshold');
