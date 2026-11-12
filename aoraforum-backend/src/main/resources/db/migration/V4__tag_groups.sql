-- <V4> Overview:
-- 1. Bổ sung nhóm thẻ có tên, trạng thái và thứ tự hiển thị riêng.
-- 2. Chuyển thẻ hiện có vào nhóm Chưa phân nhóm, giữ nguyên liên kết bài viết.
-- 3. Bỏ thứ tự thẻ, thay bằng thời gian tạo; mỗi thẻ bắt buộc thuộc một nhóm.

-- Thứ tự nhóm không trùng sau khi hoàn tất giao dịch, hỗ trợ đổi chỗ hai nhóm.
CREATE TABLE tag_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    sort_order INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT ck_tag_groups_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT ck_tag_groups_sort_order CHECK (sort_order >= 0),
    CONSTRAINT uq_tag_groups_order UNIQUE (sort_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE UNIQUE INDEX uq_tag_groups_name_ci ON tag_groups (lower(name));

ALTER TABLE tags
    ADD COLUMN group_id UUID REFERENCES tag_groups(id) ON DELETE RESTRICT,
    ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Chỉ tạo nhóm mặc định khi đã có thẻ. Thẻ cũ dùng thời điểm chuyển đổi
-- vì cấu trúc trước đó chưa lưu thời gian tạo.
INSERT INTO tag_groups (name, status, sort_order)
SELECT 'Chưa phân nhóm', 'ACTIVE', 0
WHERE EXISTS (SELECT 1 FROM tags);

UPDATE tags
SET group_id = (SELECT id FROM tag_groups WHERE name = 'Chưa phân nhóm');

ALTER TABLE tags
    ALTER COLUMN group_id SET NOT NULL,
    DROP COLUMN sort_order;

CREATE INDEX idx_tags_group_created ON tags (group_id, created_at, id);
