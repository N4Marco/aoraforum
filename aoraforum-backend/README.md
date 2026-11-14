# Aora Forum Backend

Backend Spring Boot dùng Java 17, tổ chức theo tính năng. Mã ứng dụng nằm trong `src/main/java/com/n4marco/aoraforumbackend`.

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

Lệnh xóa kết quả build cũ, biên dịch, chạy các test hiện có và đóng gói ứng dụng. Hiện repository chưa có test backend; build thành công chưa xác nhận kết nối PostgreSQL, Redis hay các dịch vụ tích hợp khi chạy ứng dụng. Sau khi đổi package, dùng `clean` để tránh giữ lại class ở vị trí cũ.
