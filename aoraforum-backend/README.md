# Backend BTL

Spring Boot quản lý định danh email, hồ sơ, phân quyền, taxonomy và nội dung. Hướng dẫn khởi động nằm ở [README của nhánh](../README.md).

- [Schema ban đầu](src/main/resources/db/migration/V1__btl_schema.sql) và [migration Profile](src/main/resources/db/migration/V2__user_profiles.sql): tổng 13 bảng nghiệp vụ. V2 tạo hồ sơ mặc định từ username cho tài khoản đang có, giữ nguyên dữ liệu bài viết.
- [Bản đồ service và controller](../docs/POST_PUBLICATION_REVIEW_REPORT.md)
- [Seed dữ liệu mẫu và kịch bản thuyết trình](../docs/DEMO_PRESENTATION.md): chạy `seed-demo.ps1` hoặc CLI riêng, không mở HTTP; `DEMO_SEED_ENABLED=true` chỉ dùng khi muốn seed cùng lần tự khởi động backend.

API Profile:

| Endpoint | Chức năng |
| --- | --- |
| `GET /api/v1/profiles/me` | Đọc hồ sơ của phiên hiện tại. |
| `PUT /api/v1/profiles/me` | Sửa username, tên hiển thị, tiểu sử, ngày sinh và giới tính. |
| `POST /api/v1/profiles/me/avatar` | Upload multipart `file`, JPEG/PNG tối đa 5 MB và 4096 × 4096 pixel; chuẩn hóa cạnh dài về tối đa 1024 pixel. |
| `DELETE /api/v1/profiles/me/avatar` | Gỡ liên kết ảnh đại diện hiện tại. |
| `GET /api/v1/profiles/public/{id}` | Hồ sơ công khai, không gồm email, ngày sinh và giới tính. |
| `GET /api/v1/profiles/public/{id}/posts?cursor=...` | Chỉ trả bản đã đăng của tác giả, không trả bản nháp hay bản đang duyệt. |

Flyway áp dụng V2 trong lần khởi động backend tiếp theo. Kiểm thử Profile dùng `mvnw.cmd -Pintegration -Dit.test=ProfileWorkflowTest verify`; PostgreSQL/Redis tạm được tạo bởi Testcontainers, HTTP dùng MockMvc và R2 được giả lập.
