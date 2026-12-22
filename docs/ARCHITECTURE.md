# Kiến trúc Aora Forum

Ứng dụng Android tổ chức mã theo tính năng và gọi REST API của Spring Boot. Backend chia thành các mô-đun nghiệp vụ. PostgreSQL lưu dữ liệu ứng dụng, Flyway quản lý thay đổi lược đồ, còn Redis lưu yêu cầu đăng nhập Google tạm thời và hỗ trợ giới hạn tần suất xác thực. Ứng dụng tải tệp đính kèm trực tiếp lên Cloudflare R2 qua URL có thời hạn do API cấp.

```mermaid
flowchart LR
    app["Ứng dụng Android"] -->|REST API| api[Spring Boot]
    api --> db[(PostgreSQL)]
    api --> redis[(Redis)]
    api -->|"Cấp URL và kiểm tra tệp đã tải lên"| r2[Cloudflare R2]
    app -->|"Tải tệp lên"| r2
    api -->|"Gửi thông báo đẩy"| fcm[Firebase Cloud Messaging]
    fcm -->|"Chuyển thông báo đến thiết bị đã đăng ký"| app
```

## Xác thực

- **Đăng nhập Google.** API khởi tạo luồng với `nonce` và `state`. Ứng dụng nhận ID token của Google qua mô-đun Android native rồi gửi token cùng `state` về API. Spring Boot xác minh token và xử lý luồng tạo tài khoản, liên kết hoặc đăng nhập. [Luồng OAuth trên Android](../aoraforum-frontend/src/features/auth/services/oauthFlow.ts) · [Dịch vụ OAuth](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/service/OAuthService.java)
- **Passkey.** API cấp tham số WebAuthn cho luồng đăng ký và đăng nhập. Ứng dụng gọi trình quản lý thông tin xác thực trên thiết bị rồi gửi kết quả về backend để xác minh. Android dùng Digital Asset Links để xác nhận liên kết giữa ứng dụng và tên miền dùng cho passkey. [Luồng passkey trên Android](../aoraforum-frontend/src/features/auth/services/passkeyFlow.ts) · [Dịch vụ passkey](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/auth/service/passkey/PasskeyService.java)

## Nội dung và kiểm duyệt

1. **Phân loại nội dung.** Quản trị viên quản lý chuyên mục, thẻ và nhóm thẻ. Thành viên dùng chuyên mục và thẻ để tìm nội dung và phân loại bài mới. [Màn hình quản lý chuyên mục và thẻ](../aoraforum-frontend/src/features/taxonomy/screens/TaxonomyScreen.tsx) · [API quản lý phân loại](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/taxonomy/controller/AdminTaxonomyController.java)
2. **Duyệt bài viết.** Khi thành viên gửi bài nháp, phiên bản bài viết được đưa vào hàng chờ duyệt. Backend công bố phiên bản nếu được duyệt hoặc lưu lý do từ chối để tác giả xem lại. Dịch vụ kiểm tra phạm vi quyền của người duyệt, sau đó lưu quyết định, nhật ký kiểm toán và sự kiện outbox trong cùng một giao dịch. [Màn hình duyệt bài](../aoraforum-frontend/src/features/content/screens/PostReviewScreen.tsx) · [Dịch vụ bài viết](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java)
3. **Xử lý vi phạm và khiếu nại.** Thành viên có thể báo cáo vi phạm hoặc khiếu nại chế tài. Kiểm duyệt viên xử lý từng vụ việc, áp dụng chế tài và giải quyết khiếu nại trong phạm vi được giao. [Màn hình kiểm duyệt](../aoraforum-frontend/src/features/moderation/screens) · [Dịch vụ kiểm duyệt](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/moderation/service/ModerationService.java)
4. **Quản lý quyền.** Quản trị viên cấp hoặc thu hồi vai trò kiểm duyệt viên trên toàn diễn đàn hoặc theo chuyên mục. Backend kiểm tra quyền và phạm vi trước khi thực hiện thao tác kiểm duyệt. [Dịch vụ quản trị tài khoản](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/administration/service/AccountAdministrationService.java)

## Luồng thông báo

- **Tạo thông báo.** Tiến trình nền đọc sự kiện duyệt bài từ outbox và tạo thông báo cho tác giả. Quyết định kiểm duyệt có thể tạo thông báo cho tài khoản liên quan. Với thông báo hệ thống đã lên lịch, backend tạo thông báo theo từng nhóm người nhận. [Xử lý sự kiện duyệt bài](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/notification/service/PostNotificationWorker.java) · [Phát hành thông báo hệ thống](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/notification/service/AnnouncementPublisher.java)
- **Gửi thông báo đẩy.** Ứng dụng đăng ký token FCM của thiết bị với API. Tác vụ định kỳ gửi các thông báo đang chờ đến thiết bị đã đăng ký và thử gửi lại khi gặp lỗi tạm thời. Khi người dùng nhấn vào thông báo, ứng dụng lấy nội dung theo ID rồi điều hướng đến màn hình tương ứng. [Đăng ký thiết bị](../aoraforum-frontend/src/features/notification/services/pushRegistration.ts) · [Tác vụ gửi thông báo](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/notification/service/PushDispatcher.java) · [Xử lý thông báo trên Android](../aoraforum-frontend/src/features/notification/hooks/usePushNotifications.ts)

## Thử luồng duyệt bài

1. Dùng tài khoản quản trị viên để tạo chuyên mục và cấp quyền kiểm duyệt chuyên mục đó cho một tài khoản khác.
2. Dùng tài khoản thành viên để gửi bài. Chuyển sang tài khoản kiểm duyệt viên và duyệt hoặc từ chối bài trong hàng chờ.
3. Mở hộp thông báo bằng tài khoản tác giả để xem kết quả. Để thử thông báo đẩy, giữ tài khoản tác giả đăng nhập trên một thiết bị Android riêng đã cấp quyền thông báo trong lúc kiểm duyệt viên xử lý bài.

[Hướng dẫn chạy backend](../aoraforum-backend/README.md#chạy-local) · [Hướng dẫn chạy Android](../aoraforum-frontend/README.md#chạy-android) · [Tệp migration Flyway](../aoraforum-backend/src/main/resources/db/migration)
