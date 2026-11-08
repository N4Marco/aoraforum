-- <V3> Overview:
-- 1. Chuẩn hóa thứ tự chuyên mục trong cùng cấp cha trước khi thêm ràng buộc duy nhất.
-- 2. Bổ sung thứ tự hiển thị cho thẻ và khởi tạo thứ tự của dữ liệu hiện có.
-- 3. Cho phép đổi chỗ hai mục trong cùng giao dịch mà không trùng thứ tự khi hoàn tất.

-- Giữ thứ tự tương đối hiện có, đánh số chuyên mục từ 0 trong từng cấp cha.
WITH ordered AS (
    SELECT id, row_number() OVER (
        PARTITION BY parent_id ORDER BY sort_order, lower(name), id
    ) - 1 AS position
    FROM categories
)
UPDATE categories c
SET sort_order = ordered.position
FROM ordered
WHERE c.id = ordered.id;

-- Các chuyên mục gốc cũng thuộc cùng một cấp cha.
-- Kiểm tra cuối giao dịch để hỗ trợ thao tác lên/xuống giữa hai mục liền kề.
ALTER TABLE categories
    ADD CONSTRAINT uq_categories_parent_order UNIQUE NULLS NOT DISTINCT (parent_id, sort_order)
    DEFERRABLE INITIALLY DEFERRED;

-- Thẻ chỉ cần tên, slug, trạng thái và thứ tự hiển thị.
ALTER TABLE tags
    ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

-- Khởi tạo thứ tự thẻ theo tên để kết quả hiển thị ổn định.
WITH ordered AS (
    SELECT id, row_number() OVER (ORDER BY lower(name), id) - 1 AS position
    FROM tags
)
UPDATE tags t
SET sort_order = ordered.position
FROM ordered
WHERE t.id = ordered.id;

-- Thứ tự thẻ không âm và không trùng sau khi hoàn tất giao dịch.
ALTER TABLE tags
    ADD CONSTRAINT ck_tags_sort_order CHECK (sort_order >= 0),
    ADD CONSTRAINT uq_tags_order UNIQUE (sort_order)
    DEFERRABLE INITIALLY DEFERRED;
