-- Các thao tác này đã có audit log và không có tác vụ xử lý outbox.
-- Giữ lịch sử sự kiện cũ, dừng để chúng nằm trong hàng chờ vô thời hạn.
UPDATE outbox_events
SET status = 'PROCESSED', processed_at = now(), entity_version = entity_version + 1
WHERE aggregate_type = 'POST'
  AND event_type IN ('POST_SUBMITTED', 'POST_LOCKED', 'POST_UNLOCKED', 'POST_RESTORED', 'POST_DELETED')
  AND status IN ('PENDING', 'RETRY');
