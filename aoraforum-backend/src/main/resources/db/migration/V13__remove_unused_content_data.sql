-- 1. Bỏ dữ liệu của các tính năng đã ngừng sử dụng.
ALTER TABLE post_revisions
    DROP COLUMN submitted_level,
    DROP COLUMN queue_priority,
    DROP COLUMN revision_type,
    DROP COLUMN change_summary,
    DROP COLUMN search_text;

DROP TABLE comment_media;
DROP TABLE comments;
DROP TABLE votes;
DROP FUNCTION validate_comment_hierarchy();
DROP FUNCTION prevent_self_vote();

DROP TABLE reputation_entries;
DROP TABLE user_reputations;
DROP TABLE user_badges;
DROP TABLE level_policies;
DROP TABLE badges;
DROP TABLE role_permissions;
DROP TABLE permissions;
DROP TABLE idempotency_records;

-- 2. Nội dung hiện chỉ có bài viết; không cần cột phân loại và số phiếu.
ALTER TABLE posts DROP CONSTRAINT fk_posts_content_item;
ALTER TABLE posts DROP COLUMN content_type;
ALTER TABLE content_items
    DROP COLUMN content_type,
    DROP COLUMN upvote_count,
    DROP COLUMN downvote_count,
    DROP COLUMN score;
ALTER TABLE posts ADD CONSTRAINT fk_posts_content_item
    FOREIGN KEY (id) REFERENCES content_items(id) ON DELETE CASCADE;

ALTER TABLE posts DROP COLUMN first_submitted_at;
ALTER TABLE user_profiles DROP COLUMN username_changed_at;
ALTER TABLE user_devices DROP COLUMN platform, DROP COLUMN last_seen_at, DROP COLUMN created_at;
ALTER TABLE revision_media DROP COLUMN caption;
ALTER TABLE tags DROP COLUMN color_token, DROP COLUMN IF EXISTS description;
ALTER TABLE audit_logs DROP COLUMN reason;

-- 3. Báo cáo được tính theo số lượt, không còn trọng số và điểm uy tín.
ALTER TABLE moderation_cases
    DROP COLUMN total_weight,
    DROP COLUMN automatic_signal,
    DROP COLUMN signal_vote_count;
ALTER TABLE moderation_cases ADD CONSTRAINT ck_moderation_cases_report_count
    CHECK (report_count >= 0);
ALTER TABLE reports DROP COLUMN weight_snapshot;
ALTER TABLE moderation_actions DROP COLUMN violation_points, DROP COLUMN reputation_delta;
ALTER TABLE violation_policies DROP COLUMN violation_points, DROP COLUMN default_action;
ALTER TABLE notification_preferences DROP COLUMN interaction_push, DROP COLUMN milestone_push;

-- 4. Giữ index cho luồng đang dùng; bỏ index tìm kiếm nội dung và index trùng.
DROP INDEX idx_post_revisions_body_json;
CREATE INDEX idx_post_revisions_queue ON post_revisions (submitted_at, id)
    WHERE status = 'REVIEWING';
CREATE INDEX idx_moderation_cases_queue ON moderation_cases (opened_at, id)
    WHERE status <> 'RESOLVED';
DROP INDEX idx_auth_identities_user;
DROP INDEX idx_categories_tree;
DROP INDEX idx_tags_active_name;
DROP INDEX idx_audit_logs_actor;
DROP INDEX idx_audit_logs_time;
DROP INDEX idx_moderation_actions_actor;
DROP INDEX idx_moderation_cases_claimed_by;
DROP INDEX idx_report_reasons_reason;
DROP INDEX idx_reports_status;
DROP INDEX idx_outbox_events_aggregate;

ALTER TABLE roles DROP COLUMN name, DROP COLUMN description, DROP COLUMN system_role;
