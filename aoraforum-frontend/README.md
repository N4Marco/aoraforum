# Aora Forum — Frontend

Ứng dụng Android dùng Expo SDK 57, React Native, TypeScript và Expo Router.

## Chạy Android

Chuẩn bị Node.js tương thích với phiên bản React Native trong lockfile, Android Studio với Android SDK, và emulator hoặc thiết bị Android. Bắt đầu với [hướng dẫn chạy backend](../aoraforum-backend/README.md#chạy-local).

1. Từ `aoraforum-frontend`, tạo `.env` theo [mẫu local](.env.example). `EXPO_PUBLIC_API_URL` dùng `http://10.0.2.2:8080/api/v1` cho emulator Android mặc định. Trên điện thoại thật, dùng địa chỉ mà thiết bị có thể truy cập, ví dụ IP LAN của máy chạy backend.
2. Đặt `google-services.json` trong `aoraforum-frontend/`. File phải thuộc Firebase project khớp với backend và Android app có package `com.n4marco.aoraforum`.
3. Cài dependency và chạy bản development build. App dùng native module cho Google Sign-In và passkeys nên cần chạy bản Android đã build.

```powershell
npm.cmd ci
npm.cmd run android
```

Dùng `npm.cmd run android:device` để chọn thiết bị. Sau khi đã cài development build, các lần mở Metro tiếp theo dùng `npm.cmd start`.

| Luồng cần thử | Cấu hình cần đối chiếu |
| --- | --- |
| Google Sign-In | Cấu hình Google OAuth của ứng dụng Android và `GOOGLE_OAUTH_CLIENT_ID` trên backend. |
| Passkeys | API dùng HTTPS trên tên miền đã cấu hình cho passkey. `/.well-known/assetlinks.json` công bố package Android và SHA-256 fingerprint của chứng chỉ ký bản cài đang dùng. |
| FCM | Thiết bị có Google Play services, người dùng đã đăng nhập và đã cấp quyền thông báo. |

## Tạo APK

Chạy `npm.cmd run android:apk:debug` để tạo APK debug hoặc `npm.cmd run android:apk` để build APK release theo cấu hình Gradle. Script tự chạy Expo prebuild và in đường dẫn APK dưới `android/app/build/outputs/apk/`. Khi phân phối APK, dùng cấu hình ký dành cho bản release.

## Cấu trúc mã nguồn

```text
src/
  app/                      # Route, layout và cấu hình điều hướng Expo Router
  bootstrap/
    auth/                   # Khôi phục phiên, chuyển hướng và trạng thái khởi tạo
    navigation/             # Thành phần giao diện của tab navigation
    providers/              # Ghép provider và hành vi dùng chung của ứng dụng
    session.ts              # Nối HTTP client với auth store và token vault
  features/
    administration/
    auth/
    content/
    home/
    moderation/
    notification/
    profile/
    taxonomy/
  shared/
    api/                    # HTTP client và chuyển lỗi thành thông báo
    config/                 # Kiểm tra biến môi trường dùng khi chạy ứng dụng
    dto/                    # Hợp đồng lỗi API dùng chung
    hooks/
    lib/                    # Hàm thời gian, deadline dùng chung
    media/dto/              # DTO upload media dùng bởi nhiều tính năng
    ui/                     # Component giao diện dùng chung
assets/                     # Ảnh, font và CSS
modules/google-sign-in/     # Expo native module cục bộ, ngoài src/features
scripts/                    # Công cụ build Android
```

Trong mỗi feature, chỉ tạo những thư mục cần dùng:

| Thư mục | Trách nhiệm |
| --- | --- |
| `api/` | Endpoint và DTO đầu vào/đầu ra của HTTP request |
| `dto/` | Kiểu dữ liệu theo hợp đồng backend, giữ nguyên tên trường và nullability |
| `enums/` | Các tập giá trị theo enum backend, giữ cùng tên như `TaxonomyStatus` |
| `screens/` | Màn hình phối hợp component, hook và trạng thái của tính năng |
| `components/` | Các phần giao diện của tính năng |
| `hooks/` | Vòng đời dữ liệu và thao tác của màn hình |
| `model/` | Kiểu dữ liệu nội bộ và store |
| `services/` | Luồng tích hợp như OAuth, passkey hoặc đăng ký push |
| `storage/` | Lưu trữ có chủ sở hữu, như token vault hoặc lịch sử tìm kiếm |
| `lib/`, `constants/` | Hàm xử lý và hằng số của tính năng |

Route trong `src/app` chỉ chọn screen, đọc tham số và cấu hình navigation; UI nằm trong `features/*/screens`. Giữ nguyên tên route khi chuyển vị trí màn hình. Editor WebView đặt các phần toolbar, dialog, document và script trong `features/content/components/editor/`; `RichPostEditor.tsx` là component điều phối.

`shared` không import `features` hoặc `bootstrap`. Những kết nối cần biết nhiều tính năng được ghép tại `bootstrap`, như callback refresh profile và vòng đời xác thực của HTTP client. Dùng alias `@/` cho mã trong `src`, `@/assets/` cho tài nguyên. File cấu hình chạy trực tiếp bằng Node, như `env.config.js`, dùng đường dẫn tương đối.

## DTO và dữ liệu giao diện

Mỗi DTO nhận/trả qua API có một file TypeScript cùng tên với DTO Java. Kiểu lồng chỉ phục vụ một DTO nằm trong cùng file, như `AuthSessionResponseUser`. UUID và thời gian truyền qua JSON là `string`; giữ riêng ý nghĩa của trường vắng (`?`) và giá trị `null`.

DTO chỉ phụ thuộc DTO hoặc kiểu hợp đồng trong `enums`, không import store, hook hoặc dữ liệu form. Những tập giá trị chuỗi được API kiểm tra, như `PostBlockType` và `AnnouncementKind`, đặt cạnh DTO sở hữu. Bản nháp và trạng thái UI nằm trong `model`: ví dụ `CategoryForm` luôn có mô tả và lựa chọn cha, trong khi `CategoryRequest` cho phép vắng hai trường đó. Hook chuẩn bị dữ liệu form trước khi gọi endpoint.

## Kiểm tra

Sau khi cài dependency và cấu hình `.env`, chạy từ `aoraforum-frontend`.

```powershell
npm.cmd run typecheck
npm.cmd run lint
```

Kiểm tra bundle Android bằng Metro:

```powershell
npx.cmd expo export --platform android --output-dir .expo/structure-check
```

Lệnh export tạo bundle JavaScript và assets. Dùng [bản Android đã build](#chạy-android) để thử các tích hợp native trên thiết bị.
