# RÀNG BUỘC DỮ LIỆU — AORA FORUM

Tài liệu này mô tả ràng buộc của 36 bảng trong `AORA_FORUM_DATABASE.dbml`. Phạm vi chỉ gồm dữ liệu nghiệp vụ; các bảng và thuộc tính thuần kỹ thuật đã lược khỏi ERD không được liệt kê.

Các giá trị dạng enum hiện được lưu bằng `VARCHAR` kết hợp `CHECK`, không phải PostgreSQL Enum. `CASCADE`, `RESTRICT` và `SET NULL` dưới đây là hành vi khi bản ghi được tham chiếu bị xóa.

## 1. Tài khoản và phân quyền

### `users`

- **Khóa:** `id` là khóa chính UUID.
- **Duy nhất:** `email` và `username` không phân biệt chữ hoa, chữ thường.
- **Bắt buộc:** `email`, `username`, `status`, `registered_at`.
- **Giới hạn:** Email tối đa 320 ký tự và không được rỗng; username dài từ 3 đến 50 ký tự.
- **Trạng thái:** Chỉ nhận `ACTIVE`, `PENDING_DELETION`, `BANNED`, `DELETED`.
- Khi trạng thái là `PENDING_DELETION`, `pending_deletion_at` phải có giá trị. Khi trạng thái là `DELETED`, `deleted_at` phải có giá trị.

### `user_profiles`

- **Khóa:** `user_id` vừa là khóa chính vừa tham chiếu `users.id`; xóa User thì hồ sơ bị xóa theo.
- Mỗi User có nhiều nhất một hồ sơ và mỗi hồ sơ thuộc đúng một User.
- `display_name` bắt buộc, không được rỗng và tối đa 100 ký tự; `bio` tối đa 500 ký tự.
- `date_of_birth` không được lớn hơn ngày hiện tại.
- `gender` có thể để trống; nếu có chỉ nhận `MALE`, `FEMALE`, `OTHER`, `UNDISCLOSED`.
- `avatar_media_id` có thể để trống, là duy nhất và tham chiếu `media_assets.id`; xóa MediaAsset thì avatar được đặt thành `NULL`.

### `roles`

- **Khóa:** `id` là khóa chính UUID; `code` là duy nhất.
- `code` bắt buộc, tối đa 50 ký tự và phải theo mẫu chữ hoa `^[A-Z][A-Z0-9_]*$`.
- `name` bắt buộc, tối đa 100 ký tự; `description` tối đa 500 ký tự.
- `system_role` bắt buộc và mặc định là `false`.

### `permissions`

- **Khóa:** `id` là khóa chính UUID.
- Cặp `(resource, action)` là duy nhất.
- `resource` và `action` bắt buộc, tối đa 80 ký tự, bắt đầu bằng chữ thường và chỉ chứa chữ thường, số, `_` hoặc `-`.
- `description` có thể để trống và tối đa 500 ký tự.

### `role_permissions`

- **Khóa chính kép:** `(role_id, permission_id)`; một quyền không được gán lặp lại cho cùng vai trò.
- `role_id` bắt buộc, tham chiếu `roles.id`; `permission_id` bắt buộc, tham chiếu `permissions.id`.
- Xóa Role hoặc Permission thì bản ghi liên kết bị xóa theo.

### `role_assignments`

- **Khóa:** `id` là khóa chính UUID.
- `user_id`, `role_id`, `assigned_by`, `scope_type`, `valid_from` bắt buộc.
- `user_id` tham chiếu User được cấp quyền và bị xóa theo User; Role, người cấp và Category phạm vi không được xóa khi còn được tham chiếu.
- `scope_type` chỉ nhận `OWN`, `CATEGORY`, `GLOBAL`.
- Khi `scope_type = CATEGORY`, `scope_category_id` bắt buộc; với `OWN` hoặc `GLOBAL`, trường này phải để trống.
- `valid_until`, nếu có, phải lớn hơn `valid_from`; `revoked_at`, nếu có, không được nhỏ hơn `valid_from`.
- Trong cùng một thời điểm chỉ có một assignment chưa thu hồi cho bộ `(user, role, scope_type, scope_category)`.

## 2. Tài nguyên

### `media_assets`

- **Khóa:** `id` là khóa chính UUID.
- `owner_id` bắt buộc, tham chiếu `users.id`; không được xóa User khi MediaAsset vẫn còn thuộc User đó.
- `type` chỉ nhận `IMAGE` hoặc `VIDEO`.
- `status` chỉ nhận `ACTIVE`, `PENDING_DELETE`, `DELETED`.
- `mime_type`, `size_bytes`, `uploaded_at` bắt buộc; `size_bytes` phải lớn hơn 0.
- Khi trạng thái là `PENDING_DELETE`, `delete_after` phải có giá trị. Khi trạng thái là `DELETED`, `deleted_at` phải có giá trị.

## 3. Nội dung và phân loại

### `categories`

- **Khóa:** `id` là khóa chính UUID.
- `name` và `slug` bắt buộc, lần lượt tối đa 100 và 120 ký tự; mỗi giá trị là duy nhất không phân biệt chữ hoa, chữ thường.
- `description` tối đa 1.000 ký tự.
- `status` chỉ nhận `ACTIVE`, `ARCHIVED`; `sort_order` phải lớn hơn hoặc bằng 0.
- `parent_id` có thể để trống, tham chiếu Category khác và không được trỏ vào chính nó.
- Trigger ngăn mọi thay đổi tạo chu trình trong cây Category; Category cha không được xóa khi vẫn còn Category con.

### `content_items`

- **Khóa:** `id` là khóa chính UUID.
- `author_id` có thể để trống; khi User bị xóa thì tác giả được đặt thành `NULL`.
- `moderation_status` chỉ nhận `CLEAN`, `REPORTED`, `UNDER_REVIEW`, `RESOLVED`.
- `upvote_count` và `downvote_count` phải lớn hơn hoặc bằng 0; `score` có thể âm.
- `created_at` bắt buộc; `deleted_at` chỉ có giá trị khi nội dung đã bị xóa mềm.
- **Nghiệp vụ:** Mỗi ContentItem phải có đúng một kiểu con là Post hoặc Comment; quy tắc này cần được bảo đảm trong transaction tạo nội dung.

### `posts`

- **Khóa:** `id` là khóa chính đồng thời liên kết một-một với `content_items.id`; xóa ContentItem thì Post bị xóa theo.
- `category_id` bắt buộc; Category không được xóa khi còn Post thuộc Category đó.
- `published_revision_id` và `pending_revision_id` có thể để trống nhưng phải tham chiếu revision thuộc chính Post; hai trường không được cùng trỏ một revision.
- `publication_status` chỉ nhận `DRAFT`, `REVIEWING`, `PUBLISHED`, `REJECTED`, `LOCKED`, `DELETED`.
- `lock_source`, nếu có, chỉ nhận `AUTHOR`, `MODERATOR`, `ADMIN`; `lock_source` và `locked_at` phải cùng có hoặc cùng trống.
- Khi trạng thái là `PUBLISHED` hoặc `LOCKED`, `published_at` phải có giá trị.
- `spoiler` bắt buộc và mặc định là `false`.
- **Nghiệp vụ:** Một Post phải có ít nhất một PostRevision; database không thể bảo đảm tối thiểu này chỉ bằng khóa ngoại vòng.

### `post_revisions`

- **Khóa:** `id` là khóa chính UUID; cặp `(post_id, revision_number)` là duy nhất.
- `post_id` và `editor_id` bắt buộc; xóa Post thì revision bị xóa theo, còn User sửa revision không được xóa khi vẫn được tham chiếu.
- `base_revision_id`, nếu có, phải trỏ đến revision thuộc cùng Post.
- `revision_number` phải lớn hơn 0; `revision_type` chỉ nhận `INITIAL`, `EDIT`.
- `status` chỉ nhận `DRAFT`, `REVIEWING`, `PUBLISHED`, `REJECTED`.
- `title` bắt buộc, không được rỗng và tối đa 300 ký tự; `body` phải là JSON object, array hoặc string.
- `submitted_level`, nếu có, phải tồn tại trong `level_policies`; `queue_priority` phải lớn hơn hoặc bằng 0.
- `change_summary` tối đa 1.000 ký tự.
- Revision khác `DRAFT` phải có `submitted_at`; revision `PUBLISHED` hoặc `REJECTED` phải có `reviewed_at`.
- Mỗi Post chỉ có tối đa một revision ở trạng thái `REVIEWING` tại một thời điểm.

### `content_reviews`

- **Khóa:** `id` là khóa chính UUID.
- `revision_id` bắt buộc; xóa revision thì review bị xóa theo.
- `reviewer_id` có thể để trống; xóa người duyệt thì trường này được đặt thành `NULL`.
- `status` chỉ nhận `PENDING`, `CLAIMED`, `DECIDED`; `decision`, nếu có, chỉ nhận `APPROVED`, `REJECTED`.
- Với `PENDING` hoặc `CLAIMED`, `decision` và `decided_at` phải trống.
- Với `CLAIMED`, phải có `reviewer_id` và `claimed_at`.
- Với `DECIDED`, phải có `reviewer_id`, `decision` và `decided_at`.
- Khi quyết định là `REJECTED`, `reason` bắt buộc và không được rỗng; lý do tối đa 2.000 ký tự.
- Mỗi revision chỉ có tối đa một review đang `PENDING` hoặc `CLAIMED`.

### `comments`

- **Khóa:** `id` là khóa chính đồng thời liên kết một-một với `content_items.id`; xóa ContentItem thì Comment bị xóa theo.
- `post_id` bắt buộc; xóa Post thì Comment bị xóa theo.
- `parent_id` và `quoted_comment_id`, nếu có, phải trỏ đến Comment trong cùng Post và không được trỏ vào chính Comment hiện tại.
- Theo constraint hiện tại, Comment được trích dẫn còn phải có cùng `depth` với Comment trích dẫn nó.
- `depth` nằm trong khoảng từ 0 đến 4. Comment gốc phải có depth 0; reply phải có depth bằng depth của cha cộng 1.
- `body` bắt buộc và phải là JSON object, array hoặc string.
- `status` chỉ nhận `ACTIVE`, `EDITED`, `DELETED`, `HIDDEN`; `spoiler` bắt buộc và mặc định là `false`.
- Comment cha hoặc Comment được trích dẫn không được xóa vật lý khi vẫn còn liên kết.

### `tags`

- **Khóa:** `id` là khóa chính UUID.
- `name` và `slug` bắt buộc, lần lượt tối đa 100 và 120 ký tự; mỗi giá trị là duy nhất không phân biệt chữ hoa, chữ thường.
- `color_token` có thể để trống và tối đa 100 ký tự.
- `status` chỉ nhận `ACTIVE`, `ARCHIVED`.

### `post_tags`

- **Khóa chính kép:** `(post_id, tag_id)`; một Tag không được gắn lặp lại vào cùng Post.
- `post_id` và `tag_id` bắt buộc.
- Xóa Post hoặc Tag thì bản ghi liên kết bị xóa theo.

### `revision_media`

- **Khóa chính kép:** `(revision_id, media_id)`; một MediaAsset không được gắn lặp trong cùng revision.
- `(revision_id, sort_order)` là duy nhất; `sort_order` phải lớn hơn hoặc bằng 0.
- `caption` có thể để trống và tối đa 500 ký tự.
- Xóa revision thì liên kết bị xóa theo; MediaAsset không được xóa vật lý khi vẫn còn được revision sử dụng.

### `comment_media`

- **Khóa chính kép:** `(comment_id, media_id)`; một MediaAsset không được gắn lặp trong cùng Comment.
- `(comment_id, sort_order)` là duy nhất; `sort_order` phải lớn hơn hoặc bằng 0.
- Xóa Comment thì liên kết bị xóa theo; MediaAsset không được xóa vật lý khi vẫn còn được Comment sử dụng.

### `featured_posts`

- **Khóa:** `id` là khóa chính UUID.
- `post_id`, `featured_by`, `route_key`, `position`, `featured_at` bắt buộc.
- Xóa Post thì bản ghi ghim bị xóa theo; người ghim không được xóa khi vẫn còn được tham chiếu.
- `route_key` tối đa 120 ký tự; `position` phải lớn hơn hoặc bằng 0.
- `revoked_at`, nếu có, không được nhỏ hơn `featured_at`.
- Trong cùng một route, một Post chỉ có một bản ghi ghim đang hiệu lực và mỗi vị trí chỉ thuộc một Post đang hiệu lực.

## 4. Tương tác cộng đồng

### `votes`

- **Khóa:** `id` là khóa chính UUID.
- `voter_id` và `target_id` bắt buộc; xóa User hoặc ContentItem thì Vote tương ứng bị xóa theo.
- Cặp `(voter_id, target_id)` là duy nhất; một User chỉ có một lựa chọn vote hiện hành trên một nội dung.
- `value` chỉ nhận `UP` hoặc `DOWN`.
- Trigger không cho phép User vote nội dung do chính mình tạo.

## 5. Kiểm duyệt

### `violation_policies`

- **Khóa:** `reason` là khóa chính.
- `reason` chỉ nhận: `UNMARKED_SPOILER`, `OFF_TOPIC`, `SPAM`, `SELF_PROMOTION`, `MISINFORMATION`, `HARASSMENT`, `HATE`, `NSFW`, `GRAPHIC_VIOLENCE`, `SCAM`, `PHISHING`, `IMPERSONATION`, `CREDIBLE_THREAT`, `COPYRIGHT`, `OTHER`.
- `severity` chỉ nhận `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, `MANUAL_REVIEW`.
- `violation_points` phải lớn hơn hoặc bằng 0.
- `default_action` chỉ nhận `RESTORE_PUBLISHED`, `FORCE_SPOILER`, `SOFT_DELETE_CONTENT`, `WARN`, `MUTE_3_DAYS`, `MUTE_7_DAYS`, `MUTE_30_DAYS`, `TEMPORARY_BAN`, `PERMANENT_BAN`, `UNLOCK_ACCOUNT`, `MARK_FALSE_REPORT`, `MANUAL_REVIEW`.
- `active` bắt buộc và mặc định là `true`.

### `moderation_cases`

- **Khóa:** `id` là khóa chính UUID.
- `target_id` bắt buộc; ContentItem không được xóa vật lý khi đang được vụ việc tham chiếu.
- `claimed_by` có thể để trống; xóa người xử lý thì trường này được đặt thành `NULL`.
- `status` chỉ nhận `OPEN`, `CLAIMED`, `UNDER_REVIEW`, `RESOLVED`.
- `severity` chỉ nhận `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, `MANUAL_REVIEW`.
- `total_weight` và `report_count` phải lớn hơn hoặc bằng 0.
- Trạng thái `CLAIMED` hoặc `UNDER_REVIEW` phải có `claimed_by` và `claimed_at`.
- Trạng thái `RESOLVED` phải có `resolved_at`.
- Mỗi ContentItem chỉ có tối đa một ModerationCase chưa `RESOLVED`.

### `reports`

- **Khóa:** `id` là khóa chính UUID.
- `reporter_id` và `target_id` bắt buộc; User hoặc ContentItem đang được Report tham chiếu không được xóa vật lý.
- Cặp `(reporter_id, target_id)` là duy nhất; một User không thể tạo nhiều Report cho cùng một nội dung.
- `moderation_case_id` có thể để trống; xóa ModerationCase thì liên kết được đặt thành `NULL`.
- Nếu gắn vào ModerationCase, Report và case phải cùng trỏ một ContentItem.
- `weight_snapshot` phải lớn hơn 0.
- `status` chỉ nhận `SUBMITTED`, `GROUPED`, `UPHELD`, `REJECTED`, `INTENTIONAL_ABUSE`, `RESOLVED`.
- Khi status không còn là `SUBMITTED` hoặc `GROUPED`, `resolved_at` phải có giá trị.
- `details` có thể để trống và tối đa 4.000 ký tự.

### `report_reasons`

- **Khóa chính kép:** `(report_id, reason)`; một lý do không được lặp trong cùng Report.
- `report_id` bắt buộc; xóa Report thì các lý do đi kèm bị xóa theo.
- `reason` bắt buộc và phải tồn tại trong `violation_policies`; policy không được xóa khi còn Report sử dụng.
- **Nghiệp vụ:** Mỗi Report phải có ít nhất một reason; quy tắc tối thiểu này cần được kiểm tra trong transaction gửi Report.

### `moderation_actions`

- **Khóa:** `id` là khóa chính UUID.
- `moderation_case_id` và `actor_id` bắt buộc; case và người thực hiện không được xóa khi còn action tham chiếu.
- `affected_user_id` có thể để trống; xóa User bị ảnh hưởng thì trường này được đặt thành `NULL`.
- `action_type` chỉ nhận `RESTORE_PUBLISHED`, `FORCE_SPOILER`, `SOFT_DELETE_CONTENT`, `WARN`, `MUTE_3_DAYS`, `MUTE_7_DAYS`, `MUTE_30_DAYS`, `TEMPORARY_BAN`, `PERMANENT_BAN`, `UNLOCK_ACCOUNT`, `MARK_FALSE_REPORT`, `COMPENSATE_APPEAL`.
- `reason` bắt buộc, không được rỗng và tối đa 4.000 ký tự.
- `before_state` và `after_state` là JSON bắt buộc.
- `violation_points` phải lớn hơn hoặc bằng 0; `reputation_delta` có thể âm, dương hoặc bằng 0.
- `reversed_at`, nếu có, không được nhỏ hơn `decided_at`.

### `account_restrictions`

- **Khóa:** `id` là khóa chính UUID; `source_action_id` là duy nhất.
- `user_id` và `source_action_id` bắt buộc; User và ModerationAction không được xóa khi còn restriction tham chiếu.
- Mỗi ModerationAction tạo tối đa một AccountRestriction.
- `restriction_type` chỉ nhận `POSTING_MUTE`, `COMMENTING_MUTE`, `INTERACTION_MUTE`, `ACCOUNT_BAN`.
- `scope_type` chỉ nhận `OWN`, `CATEGORY`, `GLOBAL`.
- Khi `scope_type = CATEGORY`, `scope_category_id` bắt buộc; với `OWN` hoặc `GLOBAL`, trường này phải để trống.
- `status` chỉ nhận `ACTIVE`, `EXPIRED`, `REVOKED`.
- `ends_at`, nếu có, phải lớn hơn `starts_at`; `revoked_at`, nếu có, không được nhỏ hơn `starts_at`.

### `appeals`

- **Khóa:** `id` là khóa chính UUID.
- `action_id` và `appellant_id` bắt buộc; ModerationAction và người khiếu nại không được xóa khi còn Appeal tham chiếu.
- `resolver_id` có thể để trống; xóa người xử lý thì trường này được đặt thành `NULL`.
- `status` chỉ nhận `PENDING`, `ACCEPTED`, `REJECTED`.
- `reason` bắt buộc, không được rỗng và tối đa 4.000 ký tự; `resolution` tối đa 4.000 ký tự.
- Với `PENDING`, `resolver_id`, `resolution`, `resolved_at` phải trống.
- Với `ACCEPTED` hoặc `REJECTED`, phải có `resolver_id`, `resolution` không rỗng và `resolved_at`.
- Mỗi ModerationAction chỉ có tối đa một Appeal đang `PENDING`.

### `appeal_media`

- **Khóa chính kép:** `(appeal_id, media_id)`; một MediaAsset không được gắn lặp trong cùng Appeal.
- `(appeal_id, sort_order)` là duy nhất; `sort_order` phải lớn hơn hoặc bằng 0.
- Xóa Appeal thì liên kết bị xóa theo; MediaAsset không được xóa vật lý khi vẫn còn được Appeal sử dụng.

## 6. Danh tiếng và cấp độ

### `badges`

- **Khóa:** `id` là khóa chính UUID; `key` là duy nhất.
- `key` bắt buộc, tối đa 80 ký tự và phải theo mẫu chữ hoa `^[A-Z][A-Z0-9_]*$`.
- `name`, `icon_token`, `color_token` bắt buộc; lần lượt tối đa 100 ký tự.
- `description` có thể để trống và tối đa 500 ký tự.
- `active` bắt buộc và mặc định là `true`.

### `level_policies`

- **Khóa:** `level` là khóa chính và chỉ nhận `LV1`, `LV2`, `LV3`, `LV4`, `LV5`.
- `minimum_points` bắt buộc, duy nhất và phải lớn hơn hoặc bằng 0.
- `badge_id` có thể để trống nhưng là duy nhất; một Badge chỉ được gắn trực tiếp với tối đa một LevelPolicy. Xóa Badge thì trường này được đặt thành `NULL`.
- `post_limit_24_hours` và `comment_limit_24_hours`, nếu có, phải lớn hơn 0; `NULL` nghĩa là không giới hạn.
- `report_weight` phải lớn hơn 0; `queue_priority` phải lớn hơn hoặc bằng 0.
- `direct_publish` bắt buộc và mặc định là `false`.

### `user_reputations`

- **Khóa:** `user_id` vừa là khóa chính vừa tham chiếu `users.id`; xóa User thì reputation bị xóa theo.
- Mỗi User có đúng một bản tổng hợp danh tiếng theo nghiệp vụ.
- `level_code` bắt buộc và phải tồn tại trong `level_policies`; LevelPolicy không được xóa khi còn User sử dụng.
- `total_points` bắt buộc và mặc định là 0; database hiện cho phép giá trị âm.
- **Nghiệp vụ:** `level_code` phải được tính lại từ `total_points` và các ngưỡng LevelPolicy sau mỗi thay đổi điểm.

### `user_badges`

- **Khóa chính kép:** `(user_id, badge_id, granted_at)`.
- `user_id`, `badge_id`, `source`, `granted_at` bắt buộc; `source` tối đa 100 ký tự.
- Xóa User thì lịch sử cấp Badge bị xóa theo; Badge không được xóa khi còn lịch sử cấp.
- `revoked_at`, nếu có, không được nhỏ hơn `granted_at`.
- Một User chỉ có tối đa một bản ghi đang hiệu lực cho cùng một Badge.

### `reputation_entries`

- **Khóa:** `id` là khóa chính UUID.
- `user_id` bắt buộc; User không được xóa vật lý khi còn lịch sử điểm tham chiếu.
- `source_type` chỉ nhận `POST_SCORE`, `COMMENT_SCORE`, `FEATURED_BONUS`, `VIOLATION_PENALTY`, `FALSE_REPORT_PENALTY`, `APPEAL_COMPENSATION`.
- `delta` bắt buộc và phải khác 0; có thể âm hoặc dương.
- `occurred_at` bắt buộc.
- **Nghiệp vụ:** Mỗi sự kiện nguồn chỉ được cộng hoặc trừ điểm một lần; hoàn tác phải tạo một entry bù trừ thay vì sửa entry cũ.

## 7. Thông báo

### `notifications`

- **Khóa:** `id` là khóa chính UUID.
- `recipient_id` bắt buộc; xóa User thì Notification bị xóa theo.
- `notification_type` chỉ nhận `REPLY`, `MENTION`, `POST_REVIEW_RESULT`, `MODERATION_ACTION`, `APPEAL_RESULT`, `SECURITY_EVENT`, `PERMISSION_CHANGED`, `ADMIN_ANNOUNCEMENT`, `UPVOTE_MILESTONE`, `COMMENT_MILESTONE`.
- `payload` là JSON bắt buộc; mặc định là object rỗng.
- `sent_at` bắt buộc; `read_at`, nếu có, không được nhỏ hơn `sent_at`.
- **Nghiệp vụ:** Cùng một sự kiện không được tạo Notification trùng cho cùng người nhận.

### `notification_preferences`

- **Khóa:** `user_id` vừa là khóa chính vừa tham chiếu `users.id`; xóa User thì preference bị xóa theo.
- Mỗi User có đúng một bộ tùy chọn thông báo theo nghiệp vụ.
- `interaction_push`, `milestone_push`, `community_push` bắt buộc và mặc định là `true`.
- Các lựa chọn này chỉ điều khiển push notification, không loại bỏ thông báo trong inbox.

## 8. Quản trị hệ thống

### `system_configs`

- **Khóa:** `key` là khóa chính, tối đa 120 ký tự và phải theo mẫu `^[a-z][a-z0-9._-]*$`.
- `value` là JSON bắt buộc.
- `updated_by` có thể để trống để hỗ trợ cấu hình khởi tạo hoặc cập nhật tự động; xóa User cập nhật thì trường này được đặt thành `NULL`.
- `updated_at` bắt buộc.
- **Nghiệp vụ:** Cấu trúc và miền giá trị của `value` phải được kiểm tra theo từng `key` trước khi lưu.

### `audit_logs`

- **Khóa:** `id` là khóa chính UUID.
- `actor_id` có thể để trống cho hành động hệ thống; xóa User thì trường này được đặt thành `NULL`.
- `action` và `target_type` bắt buộc, không được rỗng; lần lượt tối đa 120 và 80 ký tự.
- `target_id` có thể để trống đối với đối tượng không có UUID cụ thể.
- `before_value` có thể để trống; `after_value` là JSON bắt buộc.
- `reason` có thể để trống và tối đa 4.000 ký tự; `occurred_at` bắt buộc.
- AuditLog là append-only: trigger chặn mọi thao tác `UPDATE` và `DELETE`.

## 9. Ràng buộc cần tầng nghiệp vụ bảo đảm

Các quy tắc sau không thể được bảo đảm đầy đủ chỉ bằng constraint hiện tại và phải nằm trong service hoặc transaction nghiệp vụ:

- Khi tạo User phải đồng thời tạo `user_profiles`, `user_reputations` và `notification_preferences`.
- Mỗi `content_items` phải có đúng một bản ghi con trong `posts` hoặc `comments`.
- Mỗi Post phải có ít nhất một PostRevision và các con trỏ revision của Post phải được cập nhật nguyên tử.
- Mỗi Report phải có ít nhất một `report_reasons`.
- Giới hạn bài viết, bình luận, media và quyền đăng thẳng phải được kiểm tra theo LevelPolicy và SystemConfig.
- Khi thay đổi vote, kiểm duyệt hoặc giải quyết khiếu nại, dữ liệu tổng hợp như score, reputation và trạng thái liên quan phải được cập nhật trong cùng transaction hoặc qua cơ chế nhất quán tin cậy.
