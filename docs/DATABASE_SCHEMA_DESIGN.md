# Thiết kế database BTL — 12 bảng

Nhánh `btl-demo` dùng 12 bảng nghiệp vụ trong database `aoraforum_btl`. Bấm **▶** để mở code của nhánh hoặc xem [hướng dẫn chạy](../README.md).

## 1. Phạm vi

| Nhóm | Bảng | Số bảng |
| --- | --- | ---: |
| Tài khoản, email và JWT | users, auth_identities, auth_challenges, auth_sessions | 4 |
| Phân quyền | roles, role_assignments | 2 |
| Taxonomy | categories, tag_groups, tags | 3 |
| Bài viết và duyệt | posts, post_revisions | 2 |
| Media | media_assets | 1 |
| **Tổng** | | **12** |

Từ phương án 17 bảng, gộp `content_items` vào `posts`, gộp `content_reviews` vào `post_revisions` và bỏ `post_tags`, `revision_media`, `media_upload_intents`. `flyway_schema_history` là bảng kỹ thuật của Flyway.

## 2. Luồng bài và media để thuyết trình

`posts` giữ ID bài và hai con trỏ. `post_revisions` giữ nội dung đầy đủ của từng bản. Tách hai bảng giúp một bài có URL cố định, một bản để đọc và một bản để soạn hoặc duyệt.

| Thao tác với bài P1 | Ref công khai | Ref đang làm việc | Người đọc thấy |
| --- | --- | --- | --- |
| Tạo nháp R1 trên server rồi gửi duyệt | NULL | R1 | Bài chưa xuất hiện |
| QTV claim và duyệt R1 | R1 | NULL | R1 |
| Tác giả sửa và gửi R2 | R1 | R2 | R1 |
| QTV/Admin claim rồi chấp nhận R2 | R2 | NULL | R2, xem lại được R1 trong lịch sử |
| Nếu QTV/Admin từ chối R2 | R1 | R2 | R1. Lý do từ chối hiển thị riêng. |

Khi duyệt, chuyển revision sang `PUBLISHED`, đổi `published_revision_id` sang bản mới và bỏ ref đang làm việc trong một giao dịch. Lịch sử đọc các revision `PUBLISHED` của bài, trừ bản đang public. Tiêu đề, body, ID chuyên mục, ID thẻ, spoiler và media của bản trước được giữ nguyên. Tên tác giả và nhãn taxonomy lấy từ bản ghi hiện tại.

### Claim và từ chối

- Tác giả được cập nhật nội dung khi revision còn `DRAFT`. Gửi duyệt chuyển sang `REVIEWING` và ghi `submitted_at`. Nếu bị từ chối, tác giả có thể tạo nháp mới.
- Trong `REVIEWING`, `reviewer_id` trống nghĩa là chưa claim. Claim ghi ID QTV/Admin. Chủ claim có thể nhả để trả bản về hàng chờ chưa claim. Admin có thể nhận lại claim và tự xử lý bài của mình.
- Chỉ người giữ claim quyết định trên đúng `pending_revision_id`. Chấp nhận ghi `PUBLISHED`. Từ chối ghi `REJECTED` và lý do. Cả hai ghi `reviewed_at` và giữ ID người xử lý.
- Tác giả xem người claim, kết quả và lý do của bài mình. QTV xem bản đã gửi và duyệt bài của người khác theo phạm vi được giao. Với bản sửa đổi chuyên mục, kiểm tra cả chuyên mục public và chuyên mục của bản sửa. API public trả nội dung và bỏ thông tin người xử lý, claim và lý do.
- Khi ghi revision, claim hoặc duyệt, so `baseVersion` với `posts.entity_version` và cập nhật `posts.updated_at` trong cùng giao dịch. `@Version` trên `posts` chặn hai lần ghi chồng nhau, kể cả khi cả hai lệnh cùng claim một revision.

### Ảnh và video

Client gửi file qua backend. Backend kiểm tra, ghi file lên R2, lưu `media_assets` và trả `mediaId`. Mỗi block ảnh/video trong `body` giữ ID này. Thứ tự block cũng là thứ tự hiển thị.

Nếu R1 và R2 cùng dùng ảnh M1, hai bản lưu cùng ID. Nếu R2 đổi sang M2, lịch sử R1 vẫn trỏ M1. Phạm vi BTL giữ file cũ trên storage, kể cả file tải xong nhưng chưa gắn vào bài.

## 3. Quan hệ chính

```mermaid
erDiagram
    users ||--o{ auth_identities : identities
    users o|--o{ auth_challenges : challenges
    users ||--o{ auth_sessions : sessions
    users ||--o{ role_assignments : receives
    users ||--o{ role_assignments : assigned_by
    roles ||--o{ role_assignments : grants
    categories o|--o{ role_assignments : scope
    categories o|--o{ categories : parent
    tag_groups ||--o{ tags : contains
    users ||--o{ posts : authors
    posts ||--o{ post_revisions : versions
    post_revisions o|--o| posts : published_ref
    post_revisions o|--o| posts : pending_ref
    categories ||--o{ post_revisions : categorizes
    users o|--o{ post_revisions : reviews
    users ||--o{ media_assets : uploads
```

Sơ đồ thể hiện các FK chính. Thẻ trong `tag_ids` và media trong `body` là ID nằm trong JSON, nên service kiểm tra quan hệ khi ghi. Dùng `tag_ids` của bản public để lọc bài. Quản trị lưu trữ thẻ cũ bằng `ARCHIVED` để lịch sử vẫn đọc được.

## 4. Chi tiết từng bảng

Cột email, phiên, phân quyền và taxonomy bám cấu trúc hiện tại để dùng lại logic. Phần bài và media giữ các trường phục vụ luồng BTL.

<a id="users"></a>

### 4.1. users

Tài khoản sở hữu bài/media và được cấp quyền.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Định danh tài khoản. |
| email | VARCHAR(320) | Không | — | — | Email đăng ký và đăng nhập. |
| username | VARCHAR(50) | Không | — | — | Tên hiển thị. |
| status | VARCHAR(32) | Không | 'ACTIVE' | — | ACTIVE, PENDING_DELETION, BANNED hoặc DELETED. |
| email_verified_at | TIMESTAMPTZ | Có | NULL | — | Mốc xác minh email. |
| registered_at | TIMESTAMPTZ | Không | now() | — | Thời điểm tạo tài khoản. |
| pending_deletion_at | TIMESTAMPTZ | Có | NULL | — | Mốc yêu cầu xóa của vòng đời tài khoản. |
| deleted_at | TIMESTAMPTZ | Có | NULL | — | Mốc tài khoản đã được xử lý xóa. |

Email và username duy nhất không phân biệt hoa thường. Dùng username để hiển thị tên tác giả và người nhận duyệt.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/User.java#L21) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L3)

<a id="auth_identities"></a>

### 4.2. auth_identities

Thông tin xác thực email và mật khẩu.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| user_id | UUID | Không | — | FK → users.id, ON DELETE CASCADE | Chủ tài khoản đăng nhập. |
| provider | VARCHAR(20) | Không | — | — | Phương thức xác thực. Luồng email dùng LOCAL. |
| provider_subject | VARCHAR(320) | Không | — | — | Email đã chuẩn hóa của LOCAL. |
| password_hash | VARCHAR(255) | Có | NULL | — | Hash mật khẩu, bắt buộc với LOCAL. |
| verified_at | TIMESTAMPTZ | Có | NULL | — | Mốc xác minh danh tính/email. |
| linked_at | TIMESTAMPTZ | Không | now() | — | Mốc tạo identity. |
| last_used_at | TIMESTAMPTZ | Có | NULL | — | Mốc đăng nhập gần nhất. |

Luồng BTL sử dụng LOCAL, bắt buộc có password_hash. Giữ UNIQUE (provider, provider_subject) và UNIQUE (user_id, provider).

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/AuthIdentity.java#L25) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L22)

<a id="auth_challenges"></a>

### 4.3. auth_challenges

OTP xác minh và dữ liệu đăng ký tạm.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| transaction_token_hash | VARCHAR(64) | Không | — | — | Hash token giao dịch trả về client. không lưu token thô. |
| user_id | UUID | Có | NULL | FK → users.id, ON DELETE CASCADE | Tài khoản liên quan. NULL khi đăng ký chưa tạo users. |
| provisional_user_id | UUID | Có | NULL | — | ID tạm trước khi tạo user. |
| destination_hash | VARCHAR(255) | Có | NULL | — | Khóa tra cứu và giới hạn theo email đích. |
| destination | VARCHAR(320) | Có | NULL | — | Email gửi OTP. dữ liệu riêng của auth. |
| username | VARCHAR(50) | Có | NULL | — | Tên đăng ký tạm trước khi xác minh xong. |
| password_hash | VARCHAR(255) | Có | NULL | — | Hash mật khẩu đăng ký tạm. không phải mật khẩu thô. |
| purpose | VARCHAR(40) | Không | — | — | VERIFY_EMAIL hoặc RESET_PASSWORD. |
| secret_hash | VARCHAR(255) | Không | — | — | Hash OTP. |
| attempts | INTEGER | Không | 0 | — | Số lần xác minh sai. áp giới hạn hiện hành. |
| expires_at | TIMESTAMPTZ | Không | — | — | Hạn xác minh. |
| consumed_at | TIMESTAMPTZ | Có | NULL | — | Mốc challenge đã sử dụng. |
| created_at | TIMESTAMPTZ | Không | now() | — | Mốc cấp challenge. |

Giữ UNIQUE transaction_token_hash. Xác nhận challenge đúng mục đích, trong hạn, còn lượt thử và chưa sử dụng.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/AuthChallenge.java#L25) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L37)

<a id="auth_sessions"></a>

### 4.4. auth_sessions

Phiên xác thực gắn trực tiếp với người dùng.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính, tương ứng sessionId trong JWT. |
| user_id | UUID | Không | — | FK → users.id, ON DELETE CASCADE | Chủ phiên. |
| token_family_id | UUID | Không | — | — | Nhóm refresh token thuộc cùng phiên. |
| refresh_token_hash | VARCHAR(255) | Không | — | — | Hash refresh token. |
| status | VARCHAR(20) | Không | 'ACTIVE' | — | ACTIVE, REVOKED, EXPIRED hoặc COMPROMISED. |
| idle_expires_at | TIMESTAMPTZ | Không | — | — | Hạn theo thời gian không hoạt động. |
| absolute_expires_at | TIMESTAMPTZ | Không | — | — | Hạn tối đa của family/phiên. |
| last_used_at | TIMESTAMPTZ | Không | now() | — | Mốc dùng/refresh gần nhất. |
| revoked_at | TIMESTAMPTZ | Có | NULL | — | Mốc thu hồi/hết hiệu lực. |
| revoke_reason | VARCHAR(255) | Có | NULL | — | Lý do thu hồi, gồm trạng thái token đã rotate. |
| created_at | TIMESTAMPTZ | Không | now() | — | Mốc tạo phiên/token trong family. |

Giữ UNIQUE refresh_token_hash, hai mốc hết hạn và refresh rotation theo token family. Cột revoke_reason giúp nhận diện token cũ đã rotate.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/AuthSession.java#L25) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L60)

<a id="roles"></a>

### 4.5. roles

Danh mục vai trò được cấp. Quyền hành động theo vai trò được định nghĩa trong code.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| code | VARCHAR(50) | Không | — | — | Mã vai trò. ví dụ ADMIN, MODERATOR. |

Giữ UNIQUE code. Code ứng dụng quy định quyền của ADMIN, MODERATOR và quyền mặc định của người dùng.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/Role.java#L17) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L77)

<a id="role_assignments"></a>

### 4.6. role_assignments

Gán vai trò cho một người dùng theo phạm vi và thời hạn.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| user_id | UUID | Không | — | FK → users.id, ON DELETE CASCADE | Người được cấp vai trò. |
| role_id | UUID | Không | — | FK → roles.id, ON DELETE RESTRICT | Vai trò được cấp. |
| assigned_by | UUID | Không | — | FK → users.id, ON DELETE RESTRICT | Người cấp quyền. |
| scope_type | VARCHAR(20) | Không | — | — | OWN, CATEGORY hoặc GLOBAL. |
| scope_category_id | UUID | Có | NULL | FK → categories.id, ON DELETE RESTRICT | Chuyên mục gốc của scope CATEGORY, kể cả nhánh con. |
| valid_from | TIMESTAMPTZ | Không | now() | — | Bắt đầu hiệu lực. |
| valid_until | TIMESTAMPTZ | Có | NULL | — | Hết hiệu lực. NULL là quyền không có thời hạn. |
| revoked_at | TIMESTAMPTZ | Có | NULL | — | Thời điểm thu hồi vai trò. |

CATEGORY cần scope_category_id. OWN và GLOBAL để cột này NULL. Giữ UNIQUE theo user, vai trò và scope với quyền chưa thu hồi. Service kiểm thời hạn và trạng thái thu hồi.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/entity/RoleAssignment.java#L24) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L136)

<a id="categories"></a>

### 4.7. categories

Chuyên mục dạng cây, có thể lưu trữ/archive và thay đổi thứ tự hiển thị.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| parent_id | UUID | Có | NULL | FK → categories.id, ON DELETE RESTRICT | Chuyên mục cha. NULL là chuyên mục gốc. |
| name | VARCHAR(100) | Không | — | — | Tên chuyên mục. |
| slug | VARCHAR(120) | Không | — | — | Định danh dùng trong đường dẫn. |
| description | VARCHAR(1000) | Có | NULL | — | Mô tả chuyên mục. |
| status | VARCHAR(20) | Không | 'ACTIVE' | — | ACTIVE hoặc ARCHIVED. |
| sort_order | INTEGER | Không | 0 | — | Thứ tự trong các chuyên mục cùng cha. |

Giữ tên và slug duy nhất không phân biệt hoa thường, thứ tự trong mỗi nhóm cùng cha và kiểm tra chu trình cây.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/taxonomy/entity/CategoryEntity.java#L23) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L83)

<a id="tag_groups"></a>

### 4.8. tag_groups

Nhóm thẻ, có trạng thái và thứ tự riêng.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| name | VARCHAR(100) | Không | — | — | Tên nhóm thẻ. |
| status | VARCHAR(20) | Không | 'ACTIVE' | — | ACTIVE hoặc ARCHIVED. |
| sort_order | INTEGER | Không | 0 | — | Thứ tự nhóm. |

Giữ tên nhóm duy nhất không phân biệt hoa thường và thứ tự nhóm.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/taxonomy/entity/TagGroupEntity.java#L20) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L158)

<a id="tags"></a>

### 4.9. tags

Thẻ thuộc đúng một nhóm; dùng để gắn vào bài và lọc danh sách bài.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Khóa chính. |
| group_id | UUID | Không | — | FK → tag_groups.id, ON DELETE RESTRICT | Nhóm chứa thẻ. |
| name | VARCHAR(100) | Không | — | — | Tên thẻ. |
| slug | VARCHAR(120) | Không | — | — | Định danh thẻ trên URL/bộ lọc. |
| status | VARCHAR(20) | Không | 'ACTIVE' | — | ACTIVE hoặc ARCHIVED. |
| created_at | TIMESTAMPTZ | Không | now() | — | Thời điểm tạo, dùng sắp xếp thẻ trong nhóm. |

Giữ tên và slug duy nhất không phân biệt hoa thường. Khi ngừng dùng thẻ, chuyển ARCHIVED để lịch sử vẫn đọc được.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/taxonomy/entity/TagEntity.java#L24) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L168)

<a id="posts"></a>

### 4.10. posts

Định danh ổn định của bài, tác giả và hai con trỏ phiên bản.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Định danh bài, dùng trong URL. |
| author_id | UUID | Không | — | FK → users.id | Chủ bài. |
| created_at | TIMESTAMPTZ | Không | now() | — | Mốc tạo bài lần đầu. |
| published_revision_id | UUID | Có | NULL | FK ghép → post_revisions(id, post_id) | Bản public hiện tại, trống trước lần duyệt đầu. |
| pending_revision_id | UUID | Có | NULL | FK ghép → post_revisions(id, post_id) | Bản đang soạn, đang chờ hoặc vừa bị từ chối. |
| updated_at | TIMESTAMPTZ | Không | now() | — | Mốc lưu hoặc thay đổi trạng thái gần nhất. |
| entity_version | BIGINT | Không | 0 | @Version | Chặn ghi đè khi nhiều yêu cầu cùng sửa, claim hoặc duyệt. |

Hai FK ghép (revision_id, id) bảo đảm con trỏ chỉ vào revision của cùng bài. Giữ kiểm tra FK vào cuối giao dịch như hiện tại. Nếu cả hai ref có giá trị thì chúng phải khác nhau.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/entity/Post.java#L19) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L180)

<a id="post_revisions"></a>

### 4.11. post_revisions

Nội dung đầy đủ của từng phiên bản và thông tin duyệt riêng của phiên bản đó.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | Định danh phiên bản. |
| post_id | UUID | Không | — | FK → posts.id | Bài sở hữu phiên bản. |
| category_id | UUID | Không | — | FK → categories.id | Chuyên mục của phiên bản. |
| title | VARCHAR(300) | Không | — | — | Tiêu đề, có thể rỗng trong nháp. |
| body | JSONB | Không | — | — | Toàn bộ block nội dung cùng mediaId theo thứ tự. |
| tag_ids | JSONB | Không | '[]'::JSONB | — | Danh sách ID thẻ của phiên bản. |
| spoiler | BOOLEAN | Không | false | — | Cờ spoiler của phiên bản. |
| status | VARCHAR(20) | Không | 'DRAFT' | — | DRAFT, REVIEWING, PUBLISHED hoặc REJECTED. |
| created_at | TIMESTAMPTZ | Không | now() | — | Mốc tạo phiên bản. |
| submitted_at | TIMESTAMPTZ | Có | NULL | — | Mốc gửi, dùng xếp hàng duyệt. |
| reviewed_at | TIMESTAMPTZ | Có | NULL | — | Mốc quyết định, dùng làm thời điểm xuất bản cho bản được duyệt. |
| reviewer_id | UUID | Có | NULL | FK → users.id | Chủ claim khi chờ, người quyết định khi xong. Dữ liệu riêng. |
| rejection_reason | VARCHAR(2000) | Có | NULL | — | Lý do khi REJECTED. Dữ liệu riêng. |

Giữ UNIQUE (id, post_id) cho FK của hai con trỏ. CHECK giới hạn status, yêu cầu submitted_at cho bản đã gửi và yêu cầu reviewer_id, reviewed_at cho bản đã quyết định. REJECTED cần lý do khác rỗng.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/entity/PostRevision.java#L25) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L192)

<a id="media_assets"></a>

### 4.12. media_assets

Thông tin của file đã upload. R2 lưu dữ liệu ảnh và video.

| Cột | Kiểu PostgreSQL | Cho NULL | Mặc định | Khóa | Mục đích |
| --- | --- | --- | --- | --- | --- |
| id | UUID | Không | gen_random_uuid() | PK | ID được tham chiếu từ block. |
| owner_id | UUID | Không | — | FK → users.id | Người tải file. |
| object_key | VARCHAR(1024) | Không | — | UNIQUE | Key bất biến trên R2. |
| mime_type | VARCHAR(150) | Không | — | — | MIME đã kiểm tra, dùng để xác định ảnh/video. |
| size_bytes | BIGINT | Không | — | — | Dung lượng thực tế theo byte, lớn hơn 0. |
| uploaded_at | TIMESTAMPTZ | Không | now() | — | Mốc upload thành công. |

Server cấp key mới cho mỗi file và tạo row sau khi lưu file thành công. Khi gắn media, server kiểm tra chủ sở hữu, tồn tại, số lượng, loại và dung lượng.

[▶ Entity](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/integration/media/entity/MediaAsset.java#L18) · [▶ DDL](../aoraforum-backend/src/main/resources/db/migration/V1__btl_schema.sql#L220)

## 5. Tài khoản và cấu hình

Đăng ký dùng email và mật khẩu. Server tạo challenge, gửi OTP và tạo user, LOCAL identity cùng phiên khi xác minh thành công. Đăng nhập kiểm mật khẩu từ identity và trả JWT access token cùng refresh token. Giữ kiểm tra JWT theo user/session, hết hạn, thu hồi và refresh rotation.

Mailpit nhận OTP qua SMTP ở môi trường local. Resend gửi OTP khi được chọn làm provider. Giới hạn bài và media dùng hằng số trong code. Kết nối storage, provider mail và key ký JWT lấy từ cấu hình môi trường.

## 6. Các bảng và cột cắt bớt

| Phần hiện tại | Cách rút gọn |
| --- | --- |
| content_items | Chuyển author_id và created_at vào posts. Bỏ moderation_status và deleted_at của bài. |
| content_reviews | Chuyển reviewer_id và lý do vào post_revisions. Dùng status của phiên bản cho kết quả, reviewed_at cho mốc quyết định. Bỏ status, decision và claimed_at riêng. |
| posts.category_id, spoiler, publication_status, published_at | Đọc từ phiên bản được trỏ tới. Feed lấy bản public và sắp xếp theo reviewed_at. |
| posts.deleted_from_status, deleted_by, purged_at | Bỏ các cột xóa mềm, khôi phục và purge bài. |
| post_revisions.base_revision_id, revision_number, editor_id | Bỏ cơ sở so sánh và bộ đếm phiên bản. Dùng ID để phân biệt bản, reviewed_at để sắp lịch sử và posts.author_id để xác định tác giả. |
| post_revisions.entity_version | Dùng chung entity_version tại posts cho thao tác ghi. |
| post_tags | Dùng tag_ids trong revision, gồm cả lọc feed theo thẻ của bản public. |
| revision_media | Đọc mediaId theo thứ tự trong body. Bỏ bảng ghép và cột sort_order lặp. |
| media_upload_intents | Dùng luồng upload qua backend lên R2. |
| media_assets.upload_intent_id, type, status, checksum, reference_count, delete_after, deleted_at, entity_version | Ghi file đã upload thành công, suy loại từ MIME và bỏ bộ đếm cùng vòng đời dọn file nền. |
| auth_challenges.request_json, auth_sessions.device_id | Bỏ dữ liệu WebAuthn và FK thiết bị. Giữ OTP và phiên của user. |
| Index tìm kiếm nâng cao của bài | Ưu tiên truy vấn đơn giản trên bản public. Giữ PK, FK, UNIQUE và CHECK bảo vệ dữ liệu. |

## 7. Mở code khi trình bày

| Logic | Mở code |
| --- | --- |
| Lưu nháp và gửi duyệt | [▶ PostService.write](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L34) |
| Claim, nhả và quyết định | [▶ PostService.claim](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L64) · [▶ PostService.review](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L83) |
| Kiểm đúng revision chờ và version | [▶ reviewable](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L103) · [▶ checkVersion](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L130) |
| Đổi con trỏ công khai | [▶ Post.publish](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/entity/Post.java#L56) |
| Hiển thị bài và lịch sử | [▶ PostQueryService.get](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L56) · [▶ history](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L90) |
| Thông tin claim riêng | [▶ reviewInfo](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L159) |
| Upload và tra media theo body | [▶ PostMediaService.upload](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostMediaService.java#L44) · [▶ forBody](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostMediaService.java#L92) |
| Phân quyền và taxonomy | [▶ PostAccessService.canReview](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostAccessService.java#L45) · [▶ changeRoles](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/administration/service/AccountAdministrationService.java#L66) · [▶ saveCategory](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/taxonomy/service/TaxonomyService.java#L70) |
| Email, OTP, JWT | [▶ RegistrationService.start](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/service/RegistrationService.java#L46) · [▶ OtpMailService.sendOtp](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/integration/mail/service/OtpMailService.java#L17) · [▶ AuthService.login](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/service/AuthService.java#L79) · [▶ JwtAuthFilter](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/core/security/JwtAuthFilter.java#L33) |

Xem thêm [bản đồ endpoint và màn hình](POST_PUBLICATION_REVIEW_REPORT.md).

## 8. Lệch đặc tả

| Đặc tả gốc | Bản BTL |
| --- | --- |
| Ưu tiên hàng chờ theo level và cho ghi đè revision đang chờ. [▶ Xuất bản](PROJECT_SPECIFICATION.md#L182) | Mọi lượt gửi vào hàng chờ theo submitted_at. Bản gửi giữ nguyên đến khi có quyết định. |
| Local draft, đồng bộ và chống lặp request. [▶ Soạn thảo](PROJECT_SPECIFICATION.md#L248) | Nháp lưu trên server. Giữ kiểm version, bỏ lưu local và post_operations. |
| Quyết định có audit và thông báo. [▶ UC018](PROJECT_SPECIFICATION.md#L721) | QTV/Admin phải claim. Từ chối cần lý do. Admin được nhận lại và tự duyệt. Tác giả xem kết quả trong bài của mình. |
| Diff View và lịch sử từng thao tác. [▶ Sửa bài](PROJECT_SPECIFICATION.md#L218) | Giữ bản public cũ đến khi chấp nhận bản mới. Lịch sử đọc nguyên bản từng công khai. |
| Upload intent, finalize và cleanup. [▶ Upload](PROJECT_SPECIFICATION.md#L429) | Gửi file qua backend lên R2 và lưu media_assets. Giữ file để xem lại lịch sử. |
| OAuth, passkey, device và profile. [▶ Định danh](PROJECT_SPECIFICATION.md#L527) | Email, mật khẩu, OTP, JWT và refresh. Username là tên hiển thị. |
| Configs, report, khiếu nại, khóa và xóa mềm, khôi phục, comment/vote và bài nổi bật. | Ngoài phạm vi demo. Quản trị taxonomy giữ thao tác tạo, sửa, lưu trữ, đổi thứ tự và xóa mục chưa dùng. |

Migration V1 khởi tạo database BTL riêng. Dữ liệu trình bày được tạo ở database này.
