ALTER TABLE auth_challenges
    ADD COLUMN transaction_token_hash VARCHAR(64),
    ADD COLUMN provisional_user_id UUID,
    ADD COLUMN destination VARCHAR(320),
    ADD COLUMN username VARCHAR(50),
    ADD COLUMN password_hash VARCHAR(255),
    ADD COLUMN request_json TEXT;

-- Existing challenges cannot be resumed by the new API, but they still need a stable unique value
-- so the schema can be upgraded without deleting runtime data.
UPDATE auth_challenges
SET transaction_token_hash = encode(digest(id::text, 'sha256'), 'hex')
WHERE transaction_token_hash IS NULL;

ALTER TABLE auth_challenges
    ALTER COLUMN transaction_token_hash SET NOT NULL,
    ADD CONSTRAINT uq_auth_challenges_transaction_token_hash UNIQUE (transaction_token_hash);

ALTER TABLE passkey_credentials
    ADD COLUMN user_handle BYTEA,
    ADD COLUMN backup_eligible BOOLEAN,
    ADD COLUMN backup_state BOOLEAN;

-- UUID-backed user handles are always 16 bytes and match the representation used by the app.
UPDATE passkey_credentials
SET user_handle = uuid_send(user_id)
WHERE user_handle IS NULL;

ALTER TABLE passkey_credentials
    ALTER COLUMN user_handle SET NOT NULL;

CREATE INDEX idx_passkey_credentials_user_handle
    ON passkey_credentials (user_handle)
    WHERE revoked_at IS NULL;
