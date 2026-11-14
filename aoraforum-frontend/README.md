# Aora Forum — Frontend

Ứng dụng Android dùng Expo SDK 57, React Native, TypeScript và Expo Router.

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

## Kiểm tra và chạy

Chạy từ thư mục `aoraforum-frontend`. Trên PowerShell có execution policy hạn chế, dùng `npm.cmd` và `npx.cmd` thay cho `npm` và `npx`.

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd start
```

Tạo file `.env` theo `.env.example` hoặc `.env.dev.example`. `env.config.js` nạp môi trường cho Expo app config; `src/shared/config/env.js` kiểm tra biến môi trường bằng Zod.

Kiểm tra bundle Android bằng Metro:

```powershell
npx.cmd expo export --platform android --output-dir .expo/structure-check
```

Lệnh này tạo bundle JavaScript và assets. Xem [hướng dẫn build và chạy Android](../README.md#build-và-chạy-ứng-dụng-android) để tạo và cài APK.
