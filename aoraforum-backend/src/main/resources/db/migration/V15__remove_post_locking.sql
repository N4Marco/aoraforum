-- Bài viết không còn trạng thái khóa khi không có tính năng tương tác.
UPDATE posts
SET publication_status = CASE WHEN publication_status = 'LOCKED' THEN 'PUBLISHED' ELSE publication_status END,
    deleted_from_status = CASE WHEN deleted_from_status = 'LOCKED' THEN 'PUBLISHED' ELSE deleted_from_status END,
    entity_version = entity_version + 1
WHERE publication_status = 'LOCKED' OR deleted_from_status = 'LOCKED';

-- Đồng bộ snapshot dùng khi hoàn tác quyết định sau khiếu nại.
UPDATE moderation_actions
SET before_state = CASE WHEN before_state->>'status' = 'LOCKED'
        THEN jsonb_set(before_state, '{status}', '"PUBLISHED"'::jsonb) ELSE before_state END,
    after_state = CASE WHEN after_state->>'status' = 'LOCKED'
        THEN jsonb_set(after_state, '{status}', '"PUBLISHED"'::jsonb) ELSE after_state END,
    entity_version = entity_version + 1
WHERE before_state->>'status' = 'LOCKED' OR after_state->>'status' = 'LOCKED';

ALTER TABLE posts
    DROP COLUMN lock_source,
    DROP COLUMN locked_by,
    DROP COLUMN locked_at,
    DROP CONSTRAINT ck_posts_publication_status,
    DROP CONSTRAINT ck_posts_published_at;

ALTER TABLE posts
    ADD CONSTRAINT ck_posts_publication_status
        CHECK (publication_status IN ('DRAFT', 'REVIEWING', 'PUBLISHED', 'REJECTED', 'DELETED')),
    ADD CONSTRAINT ck_posts_published_at
        CHECK (publication_status <> 'PUBLISHED' OR published_at IS NOT NULL);
