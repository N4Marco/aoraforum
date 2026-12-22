# Aora Forum

Aora Forum là ứng dụng diễn đàn Android dành cho cộng đồng người chơi game. Thành viên có thể tìm bài viết theo chuyên mục hoặc thẻ, gửi bài để duyệt và báo cáo vi phạm. Kiểm duyệt viên xử lý bài chờ duyệt và báo cáo trong ứng dụng. Quản trị viên quản lý chuyên mục, vai trò tài khoản và thông báo hệ thống.

## Tính năng nổi bật

| Tính năng | Cách triển khai |
| --- | --- |
| Xác thực | Đăng nhập Google qua mô-đun Android native, hỗ trợ đăng ký và đăng nhập bằng passkey. API Spring Boot cấp phiên đăng nhập. [Luồng xác thực](docs/ARCHITECTURE.md#xác-thực) |
| Phân loại và kiểm duyệt nội dung | Quản lý chuyên mục, thẻ và nhóm thẻ. Kiểm duyệt viên duyệt bài, xử lý báo cáo, áp dụng chế tài và giải quyết khiếu nại. Phân quyền theo vai trò (RBAC) hỗ trợ phạm vi toàn diễn đàn hoặc theo chuyên mục. [Luồng kiểm duyệt](docs/ARCHITECTURE.md#nội-dung-và-kiểm-duyệt) |
| Thông báo đẩy | Firebase Cloud Messaging gửi kết quả duyệt bài, cập nhật kiểm duyệt và thông báo hệ thống tới các thiết bị Android đã đăng ký. Thành viên cũng có thể xem lại thông báo trong ứng dụng. [Luồng thông báo](docs/ARCHITECTURE.md#luồng-thông-báo) |

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Android | React Native, Expo SDK 57, Expo Router, TypeScript |
| API | Java 17, Spring Boot, Spring Security, Spring Data JPA, OpenAPI |
| Dữ liệu | PostgreSQL, Flyway để quản lý lược đồ, Redis để lưu yêu cầu xác thực tạm thời và giới hạn tần suất |
| Tích hợp | Cloudflare R2 để lưu tệp đính kèm, Firebase Cloud Messaging để gửi thông báo đẩy, Mailpit để kiểm tra email khi chạy local |
| Hạ tầng local | Docker Compose cho PostgreSQL, Redis và Mailpit |

## Chạy trên máy cá nhân

1. Khởi động hạ tầng và cấu hình API Spring Boot. [Hướng dẫn chạy backend](aoraforum-backend/README.md#chạy-local)
2. Cấu hình địa chỉ API và Firebase cho Android, sau đó chạy bản phát triển Expo. [Hướng dẫn chạy Android](aoraforum-frontend/README.md#chạy-android)
3. Khi API đang chạy, mở Swagger UI tại `http://localhost:8080/api/v1/swagger-ui.html` để xem danh sách endpoint.

## Tài liệu dự án

- [Kiến trúc và mã nguồn theo từng luồng](docs/ARCHITECTURE.md)
- [Đặc tả sản phẩm và các ca sử dụng](docs/PROJECT_SPECIFICATION.md)
- [Mô hình lớp nghiệp vụ](docs/AORA_FORUM_CLASS_SPECIFICATION.md) và [ràng buộc dữ liệu](docs/AORA_FORUM_DATA_CONSTRAINTS.md)
