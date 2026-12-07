# Aora Forum BTL

Bản demo dùng Spring Boot, PostgreSQL và Expo Android. Phạm vi gồm email/OTP/JWT, hồ sơ và avatar, cấp quyền theo chuyên mục, taxonomy, lưu nháp trên server, claim, duyệt hoặc từ chối và lịch sử bài công khai.

[Thiết kế 13 bảng](docs/DATABASE_SCHEMA_DESIGN.md) · [Bản đồ mở code](docs/POST_PUBLICATION_REVIEW_REPORT.md)

[Bộ dữ liệu và kịch bản thuyết trình](docs/DEMO_PRESENTATION.md): 42 bài, tài khoản theo vai trò/phạm vi, taxonomy archive và lịch sử. Seed bằng lệnh riêng, giữ dữ liệu đang có.

## Chạy trên Windows

Cần Java 17, Node.js, Docker Desktop và Android SDK. Mở thư mục AoraForum trên nhánh `btl-demo` rồi chạy các lệnh sau.

```powershell
docker compose -p aoraforum-btl -f docker-compose.btl.yml up -d --wait
node scripts/setup-demo.cjs
Set-Location aoraforum-backend
.\mvnw.cmd spring-boot:run
```

Backend dùng cổng **8082** và database **aoraforum_btl**. Đọc email và mật khẩu Admin trong `aoraforum-backend/.env.btl`. Xem endpoint ở [Swagger](http://localhost:8082/api/v1/swagger-ui.html).

| Service Docker | Cổng | Dữ liệu |
| --- | --- | --- |
| `postgres-btl` | 5440 | `aoraforum_btl_pgdata` |
| `redis-btl` | 6383 | `aoraforum_btl_redisdata` |
| `mailpit-btl` | SMTP 1026, [hộp thư 8026](http://localhost:8026) | Hộp thư OTP của BTL |

Mở terminal khác tại thư mục nhánh.

```powershell
Set-Location aoraforum-frontend
npm ci
npm run android
```

App mặc định gọi `http://10.0.2.2:8082/api/v1` trên máy ảo Android. Với điện thoại thật, chạy `$env:EXPO_PUBLIC_BTL_API_URL = 'http://IP_MAY_TINH:8082/api/v1'` trong terminal trước `npm run android`. App có tên **Aora Forum BTL** và package Android riêng.

Điền nhóm `R2_*` vào `aoraforum-backend/.env.btl` để demo ảnh và video. Với Resend, dùng `AUTH_EMAIL_PROVIDER=resend`, `AUTH_EMAIL_FROM` đã xác minh và `RESEND_API_KEY`. Mặc định local gửi qua Mailpit.

Compose chạy backend bằng Docker dùng file `docker-compose.btl.dev.yml` và biến riêng trong `.env.btl.dev`, theo mẫu `.env.btl.dev.example`.

## Thứ tự demo

1. Đăng nhập Admin và tạo chuyên mục, nhóm thẻ, thẻ. Đăng ký hai tài khoản với OTP rồi cấp quyền QTV cho một tài khoản.
2. Đăng nhập tác giả, lưu nháp rồi gửi duyệt. Đăng nhập QTV để claim và phê duyệt.
3. Sửa bài đã công khai, gửi lại và mở bản public để thấy nội dung cũ. QTV claim và từ chối kèm lý do. Đăng nhập tác giả để xem kết quả.
4. Gửi bản sửa mới và chấp nhận. Mở lịch sử để xem toàn bộ bản public trước đó. Kiểm tra tên người xử lý trong phần riêng của tác giả và QTV.
5. Admin viết, claim và duyệt bài của chính mình.

```powershell
# Từ aoraforum-backend, chạy kiểm thử tích hợp với Docker.
.\mvnw.cmd -Pintegration verify
```
