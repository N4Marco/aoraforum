# ĐẶC TẢ LỚP NGHIỆP VỤ — AORA FORUM

Tài liệu này mô tả các lớp trong `AORA_FORUM_CLASS_DIAGRAM.puml`. Quan hệ được biểu diễn bằng thuộc tính kiểu đối tượng thay cho khóa ngoại dạng ID; các kiểu dữ liệu và metadata chỉ phục vụ database không được thể hiện.

## 1. Tài khoản và phân quyền

### User

- **Ý nghĩa:** Tài khoản và vòng đời của người dùng.
- **Thuộc tính:** Email, username, trạng thái và thời điểm xác minh/đăng ký/chờ xóa/xóa.
- **Phương thức:**
  - `activate()`: Kích hoạt tài khoản.
  - `requestDeletion()`: Yêu cầu xóa tài khoản.
  - `restore()`: Khôi phục trong thời gian ân hạn.
  - `ban()`: Khóa tài khoản.

### UserProfile

- **Ý nghĩa:** Thông tin hồ sơ của người dùng.
- **Thuộc tính:** Người dùng, tên hiển thị, tiểu sử, ngày sinh, giới tính, avatar và thời điểm đổi username.
- **Phương thức:** `updateProfile()` cập nhật các trường hồ sơ được phép thay đổi.

### Role

- **Ý nghĩa:** Vai trò User, Moderator hoặc Admin.
- **Thuộc tính:** Mã, tên, mô tả, dấu hiệu vai trò hệ thống và tập quyền.
- **Phương thức:** `update(name, description)` cập nhật vai trò.

### Permission

- **Ý nghĩa:** Một quyền theo dạng `resource:action`.
- **Thuộc tính:** Tài nguyên, hành động và mô tả.
- **Phương thức:** Không có hành vi độc lập; quyền được dùng khi kiểm tra phân quyền.

### RoleAssignment

- **Ý nghĩa:** Gán vai trò cho người dùng trong một phạm vi.
- **Thuộc tính:** Người dùng, vai trò, người cấp, loại phạm vi, chuyên mục phạm vi, thời gian hiệu lực và thời điểm thu hồi.
- **Phương thức:**
  - `isActive()`: Kiểm tra việc gán còn hiệu lực.
  - `hasPermission(permission)`: Kiểm tra quyền trong phạm vi được giao.
  - `revoke()`: Thu hồi vai trò.

## 2. Nội dung và phân loại

### ContentItem

- **Ý nghĩa:** Lớp trừu tượng dùng chung cho bài viết và bình luận.
- **Thuộc tính:** Tác giả, trạng thái kiểm duyệt, số vote, điểm, thời điểm tạo và xóa.
- **Phương thức:**
  - `markReported()`: Đánh dấu nội dung bị báo cáo.
  - `beginModeration()`: Bắt đầu kiểm duyệt.
  - `resolveModeration()`: Kết thúc kiểm duyệt.
  - `softDelete()`: Ẩn nội dung nhưng giữ lịch sử.
  - `restore()`: Khôi phục nội dung.
  - `calculateScore()`: Tính lại điểm nội dung.

### Post

- **Ý nghĩa:** Bài viết cùng trạng thái xuất bản và tương tác.
- **Thuộc tính:** Chuyên mục, tập thẻ, revision công khai/chờ duyệt, trạng thái xuất bản, spoiler, người/nguồn khóa và các thời điểm khóa/đăng.
- **Phương thức:**
  - `saveDraft(revision)`: Lưu bản nháp.
  - `submit(level)`: Gửi bài theo đặc quyền level.
  - `publish(revision)`: Công khai revision đã duyệt.
  - `rejectRevision()`: Từ chối revision đang chờ.
  - `lock(source, actor)`: Khóa tương tác.
  - `unlock(actor)`: Mở lại tương tác.

### PostRevision

- **Ý nghĩa:** Một phiên bản nội dung của bài viết.
- **Thuộc tính:** Bài viết, người sửa, revision gốc, media, số và loại revision, tiêu đề, nội dung, trạng thái, level khi gửi, độ ưu tiên, tóm tắt thay đổi và các thời điểm xử lý.
- **Phương thức:**
  - `update(title, body)`: Sửa revision chưa được duyệt.
  - `submit(level)`: Đưa revision vào hàng chờ.
  - `approve()`: Chấp nhận revision.
  - `reject()`: Từ chối revision.
  - `compareWith(revision)`: So sánh hai revision.

### ContentReview

- **Ý nghĩa:** Một lần nhận và quyết định duyệt revision.
- **Thuộc tính:** Revision, người duyệt, trạng thái, quyết định, lý do và thời điểm xử lý.
- **Phương thức:**
  - `claim(reviewer)`: Nhận xử lý.
  - `approve(reason)`: Phê duyệt.
  - `reject(reason)`: Từ chối và lưu lý do.

### Comment

- **Ý nghĩa:** Bình luận, reply hoặc nội dung trích dẫn.
- **Thuộc tính:** Bài viết, bình luận cha/được trích dẫn, media, độ sâu, nội dung, spoiler, trạng thái và thời điểm sửa.
- **Phương thức:**
  - `replyTo(comment)`: Trả lời bình luận hợp lệ.
  - `quote(comment)`: Trích dẫn bình luận.
  - `edit(body)`: Sửa nội dung.

### Category

- **Ý nghĩa:** Chuyên mục phân loại bài viết.
- **Thuộc tính:** Chuyên mục cha, tên, slug, mô tả, trạng thái và thứ tự.
- **Phương thức:** `update()` cập nhật thông tin; `moveTo(parent)` chuyển sang chuyên mục cha mới; `reorder(position)` thay đổi thứ tự hiển thị; `archive()` ngừng sử dụng.

### Tag

- **Ý nghĩa:** Thẻ gắn với bài viết.
- **Thuộc tính:** Tên, slug, màu và trạng thái.
- **Phương thức:** `update()` cập nhật; `archive()` ngừng sử dụng.

### FeaturedPost

- **Ý nghĩa:** Việc một bài được chọn làm bài nổi bật.
- **Thuộc tính:** Bài viết, người ghim, route, vị trí và thời điểm ghim/gỡ.
- **Phương thức:** `feature(position)` ghim bài vào vị trí chỉ định; `changePosition(position)` đổi vị trí bài đã ghim; `revoke()` gỡ bài.

## 3. Tương tác cộng đồng

### Vote

- **Ý nghĩa:** Lựa chọn upvote hoặc downvote của một người trên một nội dung.
- **Thuộc tính:** Người vote, nội dung đích và giá trị vote hiện tại.
- **Phương thức:** `cast(value)` tạo vote; `change(value)` đổi lựa chọn; `retract()` hủy vote.

## 4. Kiểm duyệt

### Report

- **Ý nghĩa:** Báo cáo vi phạm đối với bài viết hoặc bình luận.
- **Thuộc tính:** Người báo cáo, nội dung đích, vụ việc kiểm duyệt, các lý do, mô tả, trọng số, trạng thái và thời điểm gửi/xử lý.
- **Phương thức:** `submit()` gửi báo cáo; `addToCase(case)` gom vào vụ việc; `uphold()` xác nhận; `reject()` bác bỏ; `markAbuse()` đánh dấu lạm dụng cố ý.

### ModerationCase

- **Ý nghĩa:** Vụ việc gom các báo cáo cùng nhắm đến một nội dung.
- **Thuộc tính:** Nội dung đích, người nhận xử lý, trạng thái, mức độ, tổng trọng số, số report và các thời điểm xử lý.
- **Phương thức:**
  - `addReport(report)`: Thêm báo cáo.
  - `calculateWeight()`: Tính tổng trọng số.
  - `claim(moderator)`: Nhận xử lý.
  - `review()`: Bắt đầu xem xét.
  - `resolve()`: Đóng vụ việc.
  - `hasConflict(user)`: Kiểm tra xung đột lợi ích.

### ModerationAction

- **Ý nghĩa:** Quyết định xử lý của người kiểm duyệt.
- **Thuộc tính:** Vụ việc, người xử lý, người bị ảnh hưởng, loại xử lý, lý do, trạng thái trước/sau, điểm vi phạm, thay đổi danh tiếng và thời điểm quyết định/hoàn tác.
- **Phương thức:** `apply()` áp dụng quyết định; `reverse()` hoàn tác bằng hành động bù trừ.

### AccountRestriction

- **Ý nghĩa:** Hạn chế đang hoặc đã áp dụng lên tài khoản.
- **Thuộc tính:** Người bị hạn chế, quyết định nguồn, loại phạm vi, chuyên mục phạm vi, loại hạn chế, thời hạn, trạng thái và thời điểm thu hồi.
- **Phương thức:** `isActive()` kiểm tra hiệu lực; `expire()` kết thúc khi hết hạn; `revoke()` gỡ trước hạn.

### Appeal

- **Ý nghĩa:** Đơn khiếu nại một quyết định kiểm duyệt.
- **Thuộc tính:** Quyết định bị khiếu nại, người gửi, người xử lý, media, trạng thái, lý do, kết luận và thời điểm gửi/xử lý.
- **Phương thức:** `submit()` gửi đơn; `accept(resolver, resolution)` chấp nhận; `reject(resolver, resolution)` từ chối.

### ViolationPolicy

- **Ý nghĩa:** Quy tắc mặc định cho từng loại vi phạm.
- **Thuộc tính:** Lý do, mức độ, điểm vi phạm, hành động mặc định và trạng thái áp dụng.
- **Phương thức:** `update()` cập nhật chính sách; `deactivate()` ngừng áp dụng.

## 5. Danh tiếng và cấp độ

### UserReputation

- **Ý nghĩa:** Điểm và level hiện tại của người dùng.
- **Thuộc tính:** Người dùng, chính sách level hiện hành, tổng điểm và level.
- **Phương thức:** `apply(delta)` áp dụng thay đổi; `recalculate()` tính lại điểm; `updateLevel()` xác định lại level.

### LevelPolicy

- **Ý nghĩa:** Ngưỡng điểm và đặc quyền của từng level.
- **Thuộc tính:** Level, huy hiệu, khóa huy hiệu, điểm tối thiểu, quota, trọng số report, ưu tiên duyệt và quyền đăng thẳng.
- **Phương thức:** `qualifies(points)` kiểm tra ngưỡng; `canPublishDirectly()` kiểm tra quyền đăng thẳng; `update()` cập nhật chính sách.

### ReputationEntry

- **Ý nghĩa:** Một thay đổi điểm danh tiếng có thể truy vết.
- **Thuộc tính:** Người dùng, nguồn phát sinh, số điểm thay đổi và thời điểm xảy ra.
- **Phương thức:** `reverse()` tạo thay đổi bù trừ.

### Badge

- **Ý nghĩa:** Định nghĩa một huy hiệu.
- **Thuộc tính:** Khóa, tên, mô tả, icon, màu và trạng thái.
- **Phương thức:** `update()` cập nhật; `deactivate()` ngừng cấp mới.

### UserBadge

- **Ý nghĩa:** Huy hiệu được cấp cho một người dùng.
- **Thuộc tính:** Người dùng, huy hiệu, nguồn cấp và thời điểm cấp/gỡ.
- **Phương thức:** `grant()` cấp huy hiệu; `revoke()` thu hồi.

## 6. Tài nguyên

### MediaAsset

- **Ý nghĩa:** Ảnh hoặc video thuộc quyền quản lý của hệ thống.
- **Thuộc tính:** Chủ sở hữu, loại, trạng thái, MIME, dung lượng và các thời điểm tải lên/chờ xóa/xóa.
- **Phương thức:** `activate()` xác nhận media hợp lệ; `scheduleDeletion()` đưa vào hàng chờ xóa.

## 7. Thông báo

### Notification

- **Ý nghĩa:** Một thông báo trong inbox của người dùng.
- **Thuộc tính:** Người nhận, loại, payload có cấu trúc, thời điểm gửi và thời điểm đọc.
- **Phương thức:** `markAsRead()` đánh dấu đã đọc; `isUnread()` kiểm tra chưa đọc.

### NotificationPreference

- **Ý nghĩa:** Lựa chọn nhận push; không ảnh hưởng thông báo in-app.
- **Thuộc tính:** Người dùng; `interactionPush` cho reply/mention; `milestonePush` cho mốc vote/bình luận; `communityPush` cho thông báo cộng đồng có thể tắt.
- **Phương thức:** `update()` cập nhật các lựa chọn; `allows(type)` kiểm tra có gửi push hay không.

## 8. Quản trị hệ thống

### SystemConfig

- **Ý nghĩa:** Một tham số nghiệp vụ có thể được Admin cấu hình.
- **Thuộc tính:** Khóa, giá trị, người cập nhật và thời điểm cập nhật.
- **Phương thức:** `update(value)` thay đổi giá trị đã được tầng nghiệp vụ kiểm tra hợp lệ.

### AuditLog

- **Ý nghĩa:** Dấu vết bất biến của hành động quản trị hoặc kiểm duyệt.
- **Thuộc tính:** Người thực hiện, hành động, đối tượng, giá trị trước tùy chọn, giá trị sau dạng JSON, lý do tùy chọn và thời điểm xảy ra.
- **Phương thức:** Không có phương thức thay đổi; bản ghi chỉ được tạo mới.
