# Aora Forum Backend

Backend Spring Boot dùng Java 17, tổ chức theo tính năng. Mã ứng dụng nằm trong `src/main/java/com/n4marco/aoraforumbackend`.

## Chạy local

Chuẩn bị JDK 17 và Docker Compose. Từ thư mục gốc của repo, chạy bằng PowerShell.

```powershell
docker compose -f docker-compose.local.yml up -d
Set-Location aoraforum-backend
```

Nếu chưa có `.env`, tạo file từ [mẫu cấu hình](.env.example) bằng `Copy-Item .env.example .env`. Profile `local` kết nối PostgreSQL, Redis và Mailpit trên các cổng do [Docker Compose](../docker-compose.local.yml) khai báo. Flyway tự áp dụng migration khi backend khởi động.

| Cấu hình trong `.env` | Dùng cho |
| --- | --- |
| `SEED_ADMIN_*` | Tạo tài khoản quản trị ban đầu cho môi trường local. |
| `GOOGLE_OAUTH_CLIENT_ID` | Client ID Google mà backend dùng để xác minh ID token do app gửi. |
| `PASSKEY_*`, `ANDROID_SHA256_CERT_FINGERPRINTS` | Tên miền và origin của passkey, cùng fingerprint của chứng chỉ ký bản Android đang kiểm thử. |
| `R2_*` | Bucket, thông tin truy cập và URL đọc media trên Cloudflare R2. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_FILE` | Dự án Firebase và đường dẫn JSON service account khớp với dự án đó. Backend đọc file khi khởi động. |
| `FCM_TOKEN_ENCRYPTION_KEY` | Khóa ngẫu nhiên 32 byte ở dạng Base64 để mã hóa token FCM khi lưu. |

Sau khi điền cấu hình, khởi động API từ `aoraforum-backend`.

```powershell
.\mvnw.cmd spring-boot:run
```

| Dịch vụ | Địa chỉ local |
| --- | --- |
| Health check | `http://localhost:8080/actuator/health` |
| Swagger UI | `http://localhost:8080/api/v1/swagger-ui.html` |
| Mailpit | `http://localhost:8025` |

Thư mục [migration Flyway](src/main/resources/db/migration) định nghĩa lược đồ hiện tại. Xem [kiến trúc dự án](../docs/ARCHITECTURE.md) để tìm các luồng nghiệp vụ và mã liên quan.

## Cấu trúc

```text
aoraforumbackend/
  AoraforumBackendApplication.java
  core/
    config/          # Cấu hình dùng chung
    controller/      # Endpoint hạ tầng của ứng dụng
    dto/             # Hợp đồng dùng chung như phản hồi lỗi
    entity/          # Dữ liệu hệ thống, audit và outbox
    exception/       # Exception và xử lý lỗi dùng chung
    filter/          # Filter HTTP dùng chung
    repository/      # Truy cập dữ liệu hệ thống
    security/        # JWT, principal và công cụ token
    util/            # Tiện ích dùng chung
  modules/
    administration/
    auth/
      config/        # Cấu hình passkey
      controller/
      dto/           # Request/response của API xác thực
      entity/
      enums/
      exception/
      model/         # Dữ liệu nội bộ, ví dụ OAuthProfile
      repository/
      seed/
      service/
        OAuthService.java
        oauth/       # Xác minh ID token của nhà cung cấp
        otp/         # Challenge OTP và giới hạn gửi mã
        passkey/     # Đăng ký, xác thực và adapter credential
    content/
    moderation/
    notification/
    profile/
    taxonomy/
  integration/
    firebase/        # Gửi push qua FCM
    mail/            # SMTP/Resend và email OTP
    media/           # Upload, kiểm tra và lưu trữ media
```

Mỗi module chứa các thư mục cần cho tính năng đó. Ví dụ `moderation/filter` chứa filter kiểm tra hạn chế tài khoản; `content/util` chứa tiện ích URL bài viết. Cấu hình môi trường và migration Flyway nằm trong `src/main/resources`; kết quả build nằm trong `target`.

## Thêm hoặc tách file

- Đặt controller, DTO, service, repository và entity cạnh nhau trong module sở hữu nghiệp vụ. Chỉ tạo thư mục khi có mã cần đặt vào đó.
- Controller xử lý HTTP và validation; service điều phối nghiệp vụ và transaction; repository truy cập dữ liệu. DTO giữ hợp đồng API, còn dữ liệu nội bộ đặt trong `model` khi cần dùng qua nhiều lớp.
- Đặt logic OTP, passkey và OAuth trong `auth`; đặt thao tác với nhà cung cấp email, push và lưu trữ trong `integration`. Chỉ đưa mã dùng chung thực sự vào `core`.
- Tách lớp khi có trách nhiệm độc lập. `OAuthService` điều phối tài khoản/phiên và giao dịch OAuth; `OAuthIdTokenVerifier` kiểm tra chữ ký, issuer, audience, nonce và thông tin người dùng trong ID token.
- Giữ package khớp đường dẫn, dùng tên thư mục kỹ thuật thống nhất như `config`, `exception`, `filter`, `util`. Khi chuyển package, cập nhật import và kiểm tra chuỗi tên lớp trong cấu hình.

## DTO và model nội bộ

`dto` chứa hợp đồng nhận/trả qua HTTP, giữ nguyên tên trường, validation và cấu trúc JSON. Record lồng chỉ dùng trong một phản hồi được giữ cùng file. Payload dùng giữa các service đặt trong `model`, như `EmailMessage`, `ValidatedVideo`, `FcmRecipient`, `PushMessage` và `NotificationText`.

Hàm `from` chỉ ánh xạ dữ liệu được truyền vào. Handler cung cấp timestamp cho `ApiErrorResponse`; `AnnouncementService` quyết định quyền sửa/hủy rồi truyền vào `AnnouncementResponse`. `NotificationTextFormatter` chuẩn bị tiêu đề và nội dung cho cả API lẫn push notification. DTO không đọc clock, truy vấn dữ liệu hoặc tự quyết định quyền.

## Kiểm tra

Chạy trong thư mục `aoraforum-backend` bằng PowerShell:

```powershell
.\mvnw.cmd clean verify
```

Maven dọn kết quả build cũ, biên dịch, chạy các bước kiểm tra đã cấu hình và đóng gói ứng dụng. Để kiểm tra kết nối môi trường, khởi động backend và mở health check theo hướng dẫn trên.
