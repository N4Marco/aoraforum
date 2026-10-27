# AoraForum

Dự án chỉ có hai môi trường vận hành:

| Môi trường | Mục đích | Cấu hình |
| --- | --- | --- |
| `local` | Máy cá nhân của từng thành viên | PostgreSQL, Redis, JWT, port và CORS được cố định trong source. Chỉ dịch vụ bên thứ ba dùng `.env`. |
| `dev` | Dev/staging trên VPS | Toàn bộ host, credential, JWT, CORS và dịch vụ bên thứ ba được truyền qua `.env.dev`. |

Không có profile hoặc cấu hình production.

## Local

Backend mặc định dùng profile `local`, nên không cần đặt `SPRING_PROFILES_ACTIVE`.

1. Tạo file credential cho dịch vụ bên thứ ba:

   ```powershell
   Copy-Item aoraforum-backend/.env.example aoraforum-backend/.env
   ```

   Điền credential Cloudflare R2 thật vào `aoraforum-backend/.env`. Google/Apple
   OAuth local là tùy chọn và cũng nằm trong file này vì đây là dịch vụ bên thứ ba.

2. Chạy toàn bộ backend stack bằng Docker:

   ```powershell
   docker compose -f docker-compose.local.yml up -d --build
   ```

   Hoặc chỉ chạy PostgreSQL, Redis và Mailpit bằng Docker rồi chạy backend từ IDE:

   ```powershell
   docker compose -f docker-compose.local.yml up -d postgres redis mailpit
   ```

Các địa chỉ local cố định:

- Backend: `http://localhost:8080`
- PostgreSQL: `localhost:5434`, database `aoraforum`
- Redis: `localhost:6382`
- Mailpit SMTP: `localhost:1025`
- Mailpit inbox: `http://localhost:8025`
- Swagger UI: `http://localhost:8080/api/v1/swagger-ui.html`

Frontend Android Emulator mặc định gọi `http://10.0.2.2:8080/api/v1`, không cần `.env`. Khi chạy trên thiết bị thật, sao chép `aoraforum-frontend/.env.example` thành `aoraforum-frontend/.env` và đổi URL sang IP LAN của máy cá nhân.

OTP local được gửi qua SMTP vào Mailpit, không ra Internet. Local không yêu cầu
biến môi trường cho PostgreSQL, Redis, JWT, SMTP, port hoặc CORS.

## Dev/staging trên VPS

1. Tạo file môi trường và thay toàn bộ placeholder:

   ```bash
   cp .env.dev.example .env.dev
   ```

2. Tạo riêng một RSA key pair cho dev. Hai biến JWT nhận DER Base64 một dòng: private key PKCS#8 và public key X.509 SubjectPublicKeyInfo. Không dùng key local đã commit.

3. Build và chạy stack:

   ```bash
   docker compose --env-file .env.dev -f docker-compose.dev.yml up -d --build
   ```

PostgreSQL và Redis không publish port ra VPS. Backend chỉ bind vào `127.0.0.1:${BACKEND_BIND_PORT}`; Nginx/Caddy của VPS phải terminate TLS và proxy domain API vào port này. Auth API dev bắt buộc dùng HTTPS.

Để chạy/build ứng dụng Android trỏ vào VPS, sao chép `aoraforum-frontend/.env.dev.example` thành `aoraforum-frontend/.env`, sau đó thay domain mẫu bằng domain HTTPS thật.

## Email, OAuth và passkey

- `local`: OTP đi vào Mailpit. `dev`: OTP được gửi bằng Resend API; domain trong
  `AUTH_EMAIL_FROM` phải được xác minh trên Resend.
- OAuth dùng Authorization Code + PKCE, state và nonce một lần. Trên dev, Google
  và Apple trả về callback HTTPS tương ứng (`GOOGLE_OAUTH_CALLBACK_URI` và
  `APPLE_OAUTH_CALLBACK_URI`); backend sau đó chuyển về deep link đã nằm trong
  `OAUTH_ALLOWED_REDIRECT_URIS`. Local có thể để trống callback Google để thử với
  một OAuth client cho phép redirect trực tiếp về `aoraforum://oauth`.
- Chỉ bật `GOOGLE_OAUTH_ENABLED` hoặc `APPLE_OAUTH_ENABLED` sau khi client ID,
  secret/callback tương ứng đã cấu hình xong. Apple client secret là JWT có hạn và
  cần được xoay trước khi hết hạn.
- Passkey native cần HTTPS, RP ID đúng domain và Digital Asset Links. Điền SHA-256
  certificate fingerprint vào `ANDROID_SHA256_CERT_FINGERPRINTS`; backend phục vụ
  `/.well-known/assetlinks.json`. `PASSKEY_ALLOWED_ORIGINS` phải chứa HTTPS origin
  và Android app origin dạng `android:apk-key-hash:<base64url-sha256-cert>`.
- `react-native-passkey` là native module. Phải tạo development build/Android build
  mới sau khi cài dependency; Expo Go không chứa module này. Passkey local được tắt
  mặc định vì `localhost` không đáp ứng quan hệ HTTPS/Digital Asset Links của ứng dụng native.

## Flyway

- Local hard-code `spring.flyway.enabled=true`.
- Dev lấy từ `FLYWAY_ENABLED` trong `.env.dev`.
- `FlywayConfig` chạy migration khi backend khởi động nếu giá trị là `true`.
- Đặt `FLYWAY_ENABLED=false` nếu schema dev được migrate bằng một bước triển khai riêng. Khi đó database phải có schema tương thích vì Hibernate vẫn dùng `ddl-auto=validate`.

## Quy tắc secret

- Không commit `.env`, `.env.dev`, private key dev, password PostgreSQL/Redis hoặc credential R2.
- File `application-local.properties` chỉ chứa credential cố định dành riêng cho local.
- Dev không có fallback secret: thiếu biến bắt buộc thì backend phải dừng ngay khi khởi tạo.
