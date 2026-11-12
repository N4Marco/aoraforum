-- <V5> Overview:
-- 1. Bổ sung version bài viết và lưu mốc gửi bài đầu tiên để chống ghi đè, lách quota.
-- 2. Lưu chuyên mục, thẻ và spoiler theo revision để bản sửa không đổi bài công khai.
-- 3. Bổ sung idempotency và trạng thái hủy lượt duyệt khi tác giả thay revision.

-- Bảo vệ bộ đếm tham chiếu khi nhiều revision cùng liên kết một media.
ALTER TABLE media_assets
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE media_upload_intents
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE posts
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN first_submitted_at TIMESTAMPTZ;

UPDATE posts p
SET first_submitted_at = (
    SELECT min(r.submitted_at) FROM post_revisions r WHERE r.post_id = p.id
);

ALTER TABLE post_revisions
    ADD COLUMN category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    ADD COLUMN spoiler BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN tag_ids JSONB NOT NULL DEFAULT '[]'::JSONB;

UPDATE post_revisions r
SET category_id = p.category_id,
    spoiler = p.spoiler,
    tag_ids = coalesce((
        SELECT jsonb_agg(pt.tag_id ORDER BY pt.tag_id) FROM post_tags pt WHERE pt.post_id = p.id
    ), '[]'::JSONB)
FROM posts p
WHERE p.id = r.post_id;

ALTER TABLE post_revisions
    ALTER COLUMN category_id SET NOT NULL,
    DROP CONSTRAINT ck_post_revisions_title,
    ADD CONSTRAINT ck_post_revisions_title CHECK (status = 'DRAFT' OR btrim(title) <> '');

ALTER TABLE content_reviews
    DROP CONSTRAINT ck_content_reviews_status,
    DROP CONSTRAINT ck_content_reviews_state,
    ADD CONSTRAINT ck_content_reviews_status CHECK (status IN ('PENDING', 'CLAIMED', 'DECIDED', 'CANCELLED')),
    ADD CONSTRAINT ck_content_reviews_state CHECK (
        (status IN ('PENDING', 'CLAIMED', 'CANCELLED') AND decision IS NULL AND decided_at IS NULL)
        OR (status = 'DECIDED' AND decision IS NOT NULL AND decided_at IS NOT NULL AND reviewer_id IS NOT NULL)
    );

CREATE TABLE post_operations (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    action VARCHAR(30) NOT NULL,
    payload_hash VARCHAR(64) NOT NULL
);

ALTER TABLE user_reputations
    ADD COLUMN entity_version BIGINT NOT NULL DEFAULT 0;
