-- <V2> Overview:
-- 1. Hoàn thiện auth_challenges để lưu token giao dịch và dữ liệu tạm cho các luồng xác thực.
-- 2. Bổ sung user handle và trạng thái sao lưu cần thiết cho thông tin đăng nhập passkey.
-- 3. Chuyển đổi dữ liệu hiện có trước khi áp dụng ràng buộc bắt buộc và chỉ mục mới.

-- Hoàn thiện dữ liệu challenge phục vụ OTP và passkey.
ALTER TABLE auth_challenges
    ADD COLUMN transaction_token_hash VARCHAR(64),
    ADD COLUMN provisional_user_id UUID,
    ADD COLUMN destination VARCHAR(320),
    ADD COLUMN username VARCHAR(50),
    ADD COLUMN password_hash VARCHAR(255),
    ADD COLUMN request_json TEXT;

-- Các challenge cũ không thể tiếp tục bằng API mới nhưng vẫn cần một giá trị duy nhất, ổn định
-- để nâng cấp cấu trúc mà không phải xóa dữ liệu đang có.
UPDATE auth_challenges
SET transaction_token_hash = encode(digest(id::text, 'sha256'), 'hex')
WHERE transaction_token_hash IS NULL;

ALTER TABLE auth_challenges
    ALTER COLUMN transaction_token_hash SET NOT NULL,
    ADD CONSTRAINT uq_auth_challenges_transaction_token_hash UNIQUE (transaction_token_hash);

-- Hoàn thiện dữ liệu chứng thực WebAuthn của passkey.
ALTER TABLE passkey_credentials
    ADD COLUMN user_handle BYTEA,
    ADD COLUMN backup_eligible BOOLEAN,
    ADD COLUMN backup_state BOOLEAN;

-- Định danh người dùng (user handle) tạo từ UUID luôn dài 16 byte
-- và khớp với cách ứng dụng biểu diễn định danh này.
UPDATE passkey_credentials
SET user_handle = uuid_send(user_id)
WHERE user_handle IS NULL;

ALTER TABLE passkey_credentials
    ALTER COLUMN user_handle SET NOT NULL;

CREATE INDEX idx_passkey_credentials_user_handle
    ON passkey_credentials (user_handle)
    WHERE revoked_at IS NULL;
