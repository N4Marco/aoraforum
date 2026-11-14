# Aora Forum

Cấu trúc và quy ước đặt mã nguồn: [frontend](aoraforum-frontend/README.md) và [backend](aoraforum-backend/README.md).

## Mục lục

- [Công nghệ](#công-nghệ)
  - [Expo ecosystem](#expo-ecosystem)
  - [Google OAuth](#google-oauth)
  - [Cloudflared Quick Tunnel](#cloudflared-quick-tunnel)
  - [Passkey/FIDO2](#passkeyfido2)
  - [Cloudflare R2](#cloudflare-r2)
  - [FCM](#fcm-firebase-cloud-messaging)
  - [Backend và email](#backend-và-email)
- [Build và chạy ứng dụng Android](#build-và-chạy-ứng-dụng-android)
  - [`npx expo run:android`](#npx-expo-runandroid)
  - [Build APK release và cài thủ công](#build-apk-release-và-cài-thủ-công)
  - [Quy trình Android chạy APK](#quy-trình-android-chạy-apk)

## Công nghệ

### Expo ecosystem

**Expo** là framework/bộ công cụ để xây dựng ứng dụng React Native. Expo cung cấp:

- **Expo SDK:** Các thư viện hỗ trợ camera, GPS, thông báo đẩy, lưu trữ, v.v.
- **Expo Go:** Ứng dụng chạy thử React Native mà không cần build native.
- **Expo CLI:** Công cụ tạo, chạy và quản lý dự án.
- **EAS (Expo Application Services):** Dịch vụ build APK, AAB (Android) hoặc IPA (iOS), đồng thời hỗ trợ phát hành và cập nhật ứng dụng.

Khi sử dụng React Native thuần, lập trình viên thường phải tự cấu hình Android SDK, Gradle, Xcode và các thư viện native. Expo giúp tự động hóa phần lớn công việc này.

**Metro** là JavaScript bundler do Meta phát triển cho React Native, tương tự Webpack hoặc Vite trong dự án web. Metro gom các file JavaScript/TypeScript, hình ảnh và tài nguyên thành bundle để thiết bị có thể chạy. Khi chạy `npx expo start`, Metro hiển thị mã QR và log điều khiển, đồng thời hỗ trợ hot reload.

**Hermes Engine** là JavaScript engine được tối ưu cho React Native. Hermes thực thi JavaScript/TypeScript, hỗ trợ biên dịch sang bytecode, quản lý bộ nhớ và tối ưu thời gian khởi động.

### Google OAuth

**Google OAuth** cho phép ứng dụng sử dụng Google để xác thực mà không cần người dùng cung cấp mật khẩu Google.

Các khái niệm liên quan:

- **OAuth 2.0:** Giao thức ủy quyền.
- **OpenID Connect (OIDC):** Lớp xác thực danh tính xây dựng trên OAuth 2.0.
- **Google Sign-In:** Tính năng đăng nhập thường sử dụng OAuth 2.0 kết hợp OIDC.

Luồng đăng nhập:

1. Người dùng chọn đăng nhập bằng Google.
2. Google xác thực người dùng.
3. Expo app nhận authorization code.
4. Backend đổi code và xác minh ID token.
5. Backend tạo phiên đăng nhập.

### Cloudflared Quick Tunnel

**Cloudflared Quick Tunnel** đưa backend chạy trên localhost ra Internet thông qua HTTPS. Cách này giúp ứng dụng Android kết nối tới backend trong quá trình phát triển và kiểm thử Passkey.

Vì Passkey cần `assetlinks.json` để khai báo mối quan hệ tin cậy giữa domain và Android app, Quick Tunnel chỉ phù hợp cho local development hoặc kiểm thử ngắn hạn. Khi triển khai lâu dài, nên sử dụng Cloudflare Named Tunnel cùng domain cố định.

### Passkey/FIDO2

**Passkey/FIDO2** là phương thức đăng nhập bằng khóa bảo mật của thiết bị, chẳng hạn như vân tay, nhận diện khuôn mặt hoặc mã khóa màn hình.

- Thiết bị giữ private key.
- Backend chỉ lưu public key.
- Backend xác minh chữ ký để xác nhận đúng thiết bị của người dùng.

Backend cần cung cấp file `assetlinks.json`, bao gồm package name và SHA-256 fingerprint của chứng chỉ ký ứng dụng. Android yêu cầu Digital Asset Links để sử dụng Passkey với ứng dụng native.

### Cloudflare R2

**Cloudflare R2** là dịch vụ Object Storage dùng để lưu trữ hình ảnh, video, tài liệu và các file khác. R2 tương thích với Amazon S3 API nên có thể sử dụng AWS SDK để thao tác.

Media được lưu bằng **Presigned URL** — URL được ký bằng thông tin xác thực R2, cho phép client thực hiện thao tác cụ thể trong một khoảng thời gian giới hạn mà không cần biết API key hoặc secret key.

### FCM (Firebase Cloud Messaging)

**FCM** là dịch vụ của Google dùng để gửi push notification hoặc data message tới Android, iOS và Web. FCM có thể gửi thông báo ngay cả khi ứng dụng không mở, tùy thuộc vào quyền thông báo và cơ chế xử lý nền của hệ điều hành.

#### Luồng gửi thông báo

1. Ứng dụng Android đăng ký với FCM để nhận FCM Registration Token.
2. Expo gửi token về backend.
3. Backend lưu token và liên kết với user/device trong PostgreSQL.
4. Moderator duyệt bài viết của người dùng.
5. Backend sử dụng Firebase Admin SDK để gửi message tới FCM.
6. FCM định tuyến message tới thiết bị tương ứng.
7. Android hoặc ứng dụng xử lý và hiển thị thông báo.

#### Các loại message

| Loại message | Mô tả |
| --- | --- |
| Notification Message | Hệ điều hành hiển thị thông báo cho người dùng. |
| Data Message | Ứng dụng tự xử lý dữ liệu nhận được. |
| Notification + Data | Vừa hiển thị thông báo, vừa truyền dữ liệu bổ sung. |

Khi người dùng nhấn thông báo, Expo có thể đọc `postId` trong data để điều hướng tới trang chi tiết bài viết.

### Backend và email

| Công nghệ | Vai trò |
| --- | --- |
| **Spring Boot** | Framework Java để xây dựng backend và REST API. |
| **Spring Security** | Hỗ trợ xác thực và phân quyền. |
| **Hibernate/JPA** | ORM ánh xạ Java object với bảng trong database. |
| **PostgreSQL** | Hệ quản trị cơ sở dữ liệu quan hệ. |
| **Redis** | Caching, quản lý session, rate limiting và message broker. |
| **Resend** | Dịch vụ gửi email qua API hoặc SMTP, hỗ trợ xác thực domain bằng SPF/DKIM và theo dõi trạng thái gửi. |
| **Mailpit** | SMTP server giả lập cho development/testing, nhận và lưu email để xem qua giao diện web mà không gửi email thật. |

## Build và chạy ứng dụng Android

### `npx expo run:android`

- Chạy `expo prebuild` nếu cần.
- Build ứng dụng Android bằng Gradle.
- Tự cài APK vào thiết bị hoặc emulator thông qua ADB.
- Thường sử dụng bản debug, có thể kết nối Metro để hot reload.

### Build APK release và cài thủ công

`expo prebuild` chỉ tạo các thư mục native, chưa tạo APK. Để build APK release:

```powershell
npx expo prebuild
cd android
.\gradlew assembleRelease
```

APK được tạo tại:

```text
android/app/build/outputs/apk/release/
```

Đặc điểm:

- Thường là bản release, không kết nối Metro.
- Không có hot reload.
- Phù hợp để kiểm thử như một APK độc lập hoặc phân phối thực tế.
- Cần cấu hình signing nếu muốn tạo bản release chuẩn.

Trong thực tế, có thể dùng EAS để build thay vì tự build bằng Gradle.

### Quy trình Android chạy APK

Quy trình chạy ứng dụng khác với quy trình build:

```text
Android OS
    ↓
Khởi chạy app process khi người dùng mở ứng dụng
    ↓
Android Runtime (ART)
    ↓
Chạy Java/Kotlin đã biên dịch thành DEX
    ↓
React Native Runtime + Hermes
    ↓
Khởi tạo JavaScript runtime và nạp JS bundle/bytecode
    ↓
React Components
    ↓
Thực thi logic và tạo cây giao diện
    ↓
Android Native UI
    ↓
Hiển thị giao diện và nhận tương tác
```

DEX (Dalvik Executable) là định dạng bytecode được Android Runtime sử dụng để thực thi phần code Java/Kotlin đã biên dịch.
