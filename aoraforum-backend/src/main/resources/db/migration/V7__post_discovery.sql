-- <V7> Overview:
-- 1. Lập chỉ mục nội dung để tìm kiếm bài viết công khai.
-- 2. Bổ sung cấu hình trọng số và suy giảm theo thời gian của Trending.

-- Chỉ lập chỉ mục chữ hiển thị trong block, không tìm nhầm metadata định dạng.
ALTER TABLE post_revisions
    ADD COLUMN search_text TEXT GENERATED ALWAYS AS
        (jsonb_path_query_array(body, '$.blocks[*].text')::TEXT) STORED;

CREATE INDEX idx_post_revisions_body_search ON post_revisions USING GIN (lower(search_text) gin_trgm_ops);

INSERT INTO system_configs (key, value)
VALUES ('feed.trending', '{"upvoteWeight":5,"downvoteWeight":1,"commentWeight":2,"ageOffsetHours":2,"decay":1.5,"minimumAgreement":0.3}'::JSONB)
ON CONFLICT (key) DO NOTHING;
