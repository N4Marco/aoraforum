# ĐẶC TẢ DỰ ÁN — AORA FORUM

> Tài liệu nguồn nghiệp vụ dùng cho quá trình phát triển Aora Forum.
>
> - Nguồn nghiệp vụ: `docs/srs.docx`, bổ sung bởi `docs/chitiet.docx` và các quyết định trực tiếp của chủ dự án.
> - Mô hình lớp nghiệp vụ: `docs/AORA_FORUM_CLASS_DIAGRAM.puml`; mọi thay đổi cấu trúc domain trong sơ đồ phải được đồng bộ lại vào tài liệu này.
> - Đối chiếu nền tảng frontend: `package.json` và `app.json`.
> - Cập nhật gần nhất: 07/10/2026.
> - Trạng thái: bản nền tảng ban đầu, còn các điểm cần xác nhận trong mục 1.10.

## Cách sử dụng tài liệu

1. Đây là nguồn tham chiếu nghiệp vụ chính cho các task tiếp theo. Không suy diễn thêm nghiệp vụ chỉ từ giao diện hoặc mã nguồn hiện có.
2. Khi một task đụng tới use case cụ thể, phải đọc lại use case đó và các quy tắc dùng chung liên quan trong tài liệu này. Nếu nội dung đã được cập nhật thì bản mới nhất trong file này được ưu tiên.
3. Nội dung `BIZ-*` tại mục 1.10 là quyết định sản phẩm còn dùng baseline tạm. Các quyết định kỹ thuật khác trong tài liệu được coi là mặc định triển khai cho tới khi có yêu cầu thay đổi.
4. Nội dung có nhãn **Chuẩn hóa** là cách tổ chức lại thông tin đã có trong SRS để dễ phát triển; nó không tự tạo thêm chức năng mới.
5. `srs.docx` là tài liệu gốc lịch sử. Nếu file này và SRS mâu thuẫn sau một lần cập nhật có chủ đích, quyết định mới nhất ghi tại đây được ưu tiên.

---

# PHẦN 1 — TỔNG QUAN SẢN PHẨM, KIẾN TRÚC VÀ YÊU CẦU CHUNG

## 1.1. Bối cảnh và mục tiêu

Aora Forum là ứng dụng diễn đàn dành riêng cho cộng đồng người chơi **Wuthering Waves** trong phạm vi hiện tại. Việc giới hạn ở một trò chơi không thay đổi kiến trúc diễn đàn tổng quát, nhưng nó quyết định taxonomy, nội dung, chuyên mục, thẻ, tìm kiếm, thông báo và cách gọi tên trên giao diện. Sản phẩm tạo một không gian tập trung để người chơi:

- đọc, tìm kiếm và thảo luận nội dung;
- tạo bài viết có nội dung đa phương tiện;
- bình luận nhiều tầng và bình chọn nội dung;
- xây dựng điểm uy tín, cấp độ và huy hiệu thông qua đóng góp;
- báo cáo nội dung vi phạm và khiếu nại quyết định xử phạt;
- tham gia trong một môi trường có quy trình duyệt, kiểm duyệt và lưu vết rõ ràng.

Hệ thống nhấn mạnh bốn trụ cột:

1. Vòng đời bài viết được kiểm soát bằng máy trạng thái.
2. Phân quyền theo vai trò, hướng tới mô hình ARS (`Action - Resource - Scope`).
3. Gamification khuyến khích đóng góp có chất lượng.
4. Kiểm duyệt dựa trên hàng chờ, lịch sử xử lý và khả năng khiếu nại.

Wiki Wuthering Waves là một project độc lập. Aora Forum không dùng chung cơ sở dữ liệu, không đồng bộ nội dung và không phụ thuộc Wiki để hoạt động. Trong tương lai hai project có thể đặt liên kết hoặc nội dung giới thiệu chéo; việc đó là cross-promotion, không phải tích hợp dữ liệu và hiện chưa thuộc min scope.

## 1.2. Phạm vi sản phẩm

### Phạm vi người dùng cuối

- Đăng ký, đăng nhập và đăng xuất bằng email/mật khẩu; dự kiến hỗ trợ OAuth và Passkey.
- Quản lý mật khẩu và vòng đời tài khoản.
- Xem hồ sơ cá nhân/công khai và cập nhật hồ sơ.
- Xem bảng tin, xem theo chuyên mục và tìm kiếm có bộ lọc.
- Soạn, lưu nháp, gửi đăng và chỉnh sửa bài viết.
- Upvote/downvote bài viết hoặc bình luận.
- Tạo bình luận và trả lời bình luận nhiều tầng.
- Báo cáo nội dung vi phạm.
- Gửi khiếu nại đối với quyết định xử phạt.
- Nhận thông báo liên quan đến duyệt bài, xử phạt và khiếu nại.

### Phạm vi kiểm duyệt và quản trị

- Xem và xử lý hàng chờ duyệt bài.
- Xem và xử lý hàng chờ báo cáo vi phạm.
- Xem và xử lý hàng chờ khiếu nại.
- Đánh dấu hoặc gỡ bài viết nổi bật.
- Quản lý chuyên mục và thẻ.
- Cấu hình động một số giới hạn hệ thống.
- Xem danh sách tài khoản và phân quyền.
- Lưu vết các hành động mang tính phán xét hoặc quản trị.

### Phạm vi nền tảng

- Min scope phát hành là **ứng dụng Android**.
- iOS là hướng mở rộng sau này khi ngân sách cho hệ sinh thái/phát hành Apple cho phép; không phải deliverable của min scope.
- Không xây dựng hoặc phát hành bản Web. Cấu hình React Native Web đang tồn tại trong repository chỉ là khả năng kỹ thuật của scaffold, không phải yêu cầu sản phẩm.
- Dashboard cho QTV/Admin là giao diện mobile trong cùng phạm vi ứng dụng Android, không phải web dashboard riêng.
- Backend vẫn là dịch vụ độc lập phục vụ mobile app.

## 1.3. Tác nhân và ranh giới quyền hạn

| Tác nhân                                   | Mô tả                                  | Quyền nghiệp vụ cốt lõi                                                                                                       |
| ------------------------------------------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Khách (`Guest`)                            | Chưa có phiên đăng nhập                | Đăng ký, đăng nhập, xem bảng tin công khai, tìm kiếm nội dung công khai                                                       |
| Người dùng (`User`)                        | Tài khoản đã đăng nhập và còn hiệu lực | Toàn bộ quyền của Khách; quản lý hồ sơ/tài khoản; tạo và tương tác nội dung; báo cáo; khiếu nại                               |
| Quản trị viên nội dung (`QTV`/`Moderator`) | Người dùng được cấp quyền kiểm duyệt   | Dùng Dashboard mobile để duyệt bài, xử lý vi phạm/khiếu nại và chọn bài nổi bật trong phạm vi được giao                       |
| Admin                                      | Vai trò quản trị cao nhất              | Dùng Dashboard mobile để quản lý chuyên mục/thẻ, cấu hình hệ thống, tài khoản và phân quyền; có thể tham gia xử lý kiểm duyệt |
| Hệ thống                                   | Tác nhân tự động                       | Gửi OTP/thông báo, chạy tác vụ định kỳ, cập nhật trạng thái, vô danh hóa, thu hồi phiên, áp dụng cấu hình                     |

Quy tắc chuẩn hóa:

- “Quản trị viên” trong một số đoạn SRS được hiểu là QTV/Moderator khi nói về kiểm duyệt nội dung; `Admin` được giữ riêng cho quyền hệ thống.
- Khách không được tạo bài, bình luận, vote, báo cáo hoặc khiếu nại. Mô tả tác nhân ban đầu có câu cho phép Khách tương tác/tạo bài, nhưng toàn bộ use case chi tiết yêu cầu đăng nhập; đặc tả chi tiết được ưu tiên.
- Client chỉ ẩn/hiện chức năng để cải thiện UX. Backend luôn phải kiểm tra lại token, vai trò và phạm vi quyền.

## 1.4. Thuật ngữ

| Thuật ngữ         | Ý nghĩa                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| SRS               | Đặc tả yêu cầu phần mềm (`Software Requirements Specification`)              |
| Use case          | Ca sử dụng mô tả tương tác giữa tác nhân và hệ thống                         |
| RBAC              | Kiểm soát truy cập dựa trên vai trò (`Role-Based Access Control`)            |
| ARS               | Mô hình quyền theo `Action - Resource - Scope`                               |
| State Machine     | Máy trạng thái quản lý vòng đời đối tượng như bài viết hoặc tài khoản        |
| Gamification      | Điểm uy tín, cấp độ, huy hiệu và đặc quyền nhằm khuyến khích đóng góp        |
| Diff View         | Giao diện so sánh nội dung gốc và phiên bản chỉnh sửa                        |
| QTV / Mod         | Người kiểm duyệt nội dung (`Moderator`)                                      |
| Soft delete       | Đánh dấu đã xóa nhưng vẫn giữ bản ghi cần thiết để bảo toàn liên kết/lịch sử |
| Anonymization     | Vô danh hóa dữ liệu định danh cá nhân để không còn truy ngược người dùng     |
| Optimistic UI     | Cập nhật giao diện trước khi server xác nhận, sau đó xác nhận hoặc hoàn tác  |
| Cursor pagination | Phân trang bằng con trỏ thay vì số trang tuyệt đối                           |

## 1.5. Kiến trúc và công nghệ mục tiêu

### 1.5.1. Frontend mobile

Nền tảng đang được thiết lập trong repository:

| Nhóm                  | Công nghệ/phiên bản nền                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| Framework             | Expo SDK `~57.0.15`, React Native `0.86.2`, React `19.2.3`                                             |
| Ngôn ngữ              | TypeScript `~6.0.3`; một số scaffold hiện vẫn là JavaScript/JSX                                        |
| Điều hướng            | Expo Router `~57.0.15`, typed routes đang bật                                                          |
| UI/styling            | NativeWind `^4.2.6`, Tailwind CSS `^3.4.17`, `@expo/ui`, `@expo/vector-icons`                          |
| Animation/gesture     | React Native Reanimated `4.5.1`, Worklets `0.10.1`, Gesture Handler `~2.32.0`                          |
| State/network         | Zustand `^5.0.15`, Axios `^1.19.0`                                                                     |
| Bảo mật cục bộ        | Expo SecureStore `~57.0.1` trên Android/native; không thiết kế luồng lưu token cho Web trong min scope |
| Media/hiển thị        | Expo Image, Expo Symbols, Expo Glass Effect                                                            |
| Nền tảng UI           | Safe Area Context, React Native Screens, Expo Status Bar/System UI                                     |
| Kiểm thử/mô phỏng API | MSW `^2.15.0` đã có trong devDependencies                                                              |

Theo [tài liệu Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/), bộ phiên bản kỹ thuật tương thích gồm React Native 0.86 và React 19.2.3; Android hỗ trợ từ Android 7+. Tài liệu SDK cũng nêu khả năng iOS/Web, nhưng điều đó không mở rộng phạm vi sản phẩm hiện tại ngoài Android. Khi thêm thư viện Expo phải kiểm tra đúng tài liệu phiên bản `v57.0.0` và ưu tiên công cụ cài đặt tương thích của Expo.

Lưu ý: source hiện tại là scaffold/đoạn triển khai dở dang và không phải nguồn nghiệp vụ. Chỉ package đã khai báo trong `package.json` mới được coi là dependency nền đã cài; không suy ra một thư viện đã sẵn sàng chỉ vì source cũ đang import nó.

### 1.5.2. Backend và dữ liệu

- Java Spring Boot.
- Spring Data JPA và Hibernate.
- Spring Security.
- JWT ngắn hạn cho access token; refresh token opaque có rotation và session state để thu hồi/phát hiện reuse.
- OAuth và Passkey/FIDO2 cho các phương thức xác thực bổ sung.
- PostgreSQL cho dữ liệu quan hệ, nội dung, cây bình luận, hàng chờ và lịch sử kiểm duyệt.
- Redis cho cache, blacklist/thu hồi token và rate limiting.
- Flyway để quản lý phiên bản cơ sở dữ liệu.
- Cloudflare R2 làm object storage cho media; phân phối qua CDN.
- Firebase Cloud Messaging (FCM) cho push notification.
- Tác vụ định kỳ của Spring (`@Scheduled`) cho các quy trình nền như xử lý tài khoản hết thời gian ân hạn.

### 1.5.3. Triển khai

- Backend, cơ sở dữ liệu và bộ nhớ đệm được đóng gói bằng Docker container riêng.
- GitHub quản lý mã nguồn và là nền tảng dự kiến cho CI/CD.
- Trong min scope, EAS Build dùng để tạo APK/AAB Android và phục vụ quy trình phát hành Android. Binary iOS/IPA chỉ được xét ở giai đoạn mở rộng sau này.
- [EAS Update](https://docs.expo.dev/eas-update/introduction/) chỉ dùng cho phần tương thích không-native như JavaScript, styling và assets. Thay đổi native code, native dependency, quyền ứng dụng hoặc Expo SDK cần binary/runtime mới và quy trình phát hành phù hợp.
- EAS Update mới là định hướng trong SRS, chưa phải năng lực đã bật trong repository: `package.json` hiện chưa khai báo `expo-updates` và chưa có `eas.json`.
- Bản Android phải tuân thủ quy định Google Play; yêu cầu App Store chỉ áp dụng khi dự án chính thức mở phạm vi iOS.

## 1.6. Mô hình trạng thái và quy tắc xuyên module

### 1.6.1. Trạng thái tài khoản

| Trạng thái/thuộc tính       | Ý nghĩa và hành vi                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `Active`                    | Tài khoản hoạt động bình thường theo quyền được cấp                                                 |
| `Pending_Deletion`          | Đã yêu cầu xóa; không tạo phiên bình thường; có thể khôi phục trong 30 ngày                         |
| `Banned`                    | Bị khóa đăng nhập tạm thời hoặc theo quyết định xử phạt; thông báo phải có lý do và thời hạn nếu có |
| `Muted` / hạn chế tương tác | Không được đăng bài/bình luận hoặc thực hiện một số tương tác; phạm vi và thời hạn cần lưu rõ       |
| `Deleted`                   | Đã qua thời gian ân hạn, dữ liệu định danh được vô danh hóa và bản ghi được soft-delete             |

Quy tắc hồ sơ mặc định:

- Public: username/display name, avatar, bio, level, badge, điểm uy tín, thống kê đóng góp và nội dung công khai.
- Private, chỉ chủ tài khoản và người có quyền kiểm duyệt hợp lệ: email, ngày sinh, provider/passkey, session, lịch sử vi phạm chi tiết và nội dung nháp.
- Username duy nhất và chỉ đổi một lần trong 30 ngày. Avatar và bio có thể đổi không cooldown nhưng chịu rate limit; thay avatar phải xóa media cũ qua lifecycle.
- Email đổi bằng luồng riêng, phải xác thực lại tài khoản và xác minh email mới; không dùng form sửa profile thông thường.
- Ngày sinh chỉ đặt một lần; sửa lại cần quy trình hỗ trợ/Admin và audit để tránh lạm dụng chính sách độ tuổi.
- Số lượng vi phạm không công khai trên profile người khác. Chủ tài khoản thấy lịch sử của mình; QTV/Admin chỉ thấy trong scope công việc.

Quy tắc xóa tài khoản:

1. Người dùng phải xác thực lại trước khi gửi yêu cầu xóa.
2. Yêu cầu thành công chuyển tài khoản sang `Pending_Deletion`, thu hồi mọi phiên và thông báo ngày xử lý.
3. Trong 30 ngày, đăng nhập vào tài khoản này không tạo phiên ngay mà hiển thị lựa chọn khôi phục.
4. Từ ngày thứ 31, tác vụ nền vô danh hóa email, mật khẩu, ngày sinh và dữ liệu nhận dạng khác; xóa avatar trên R2; đổi tên hiển thị thành `[Tài khoản đã xóa]`; chuyển trạng thái `Deleted`.
5. Bài viết/bình luận cũ được giữ để không phá vỡ hội thoại và khóa ngoại.

### 1.6.2. Trạng thái bài viết và phiên bản chỉnh sửa

Trạng thái xuất bản và trạng thái kiểm duyệt là hai trục riêng để tránh việc một bài đang công khai bị mất trạng thái gốc chỉ vì nhận report.

| Trạng thái xuất bản | Ý nghĩa và hành vi                                                                                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Draft`             | Bản nháp được server lưu hộ; không xuất hiện công khai, chỉ tác giả thấy trong khu vực cá nhân. Local draft là bản dự phòng UX, không thay thế record server sau khi đồng bộ thành công         |
| `Reviewing`         | Tác giả đã bấm đăng bài mới hoặc gửi phiên bản chỉnh sửa và nội dung đang chờ QTV/Admin duyệt                                                                                                   |
| `Published`         | Nội dung công khai trên feed, tìm kiếm và chuyên mục                                                                                                                                            |
| `Rejected`          | Kết quả QTV/Admin từ chối một bài/revision đang chờ; tác giả nhận lý do nếu có                                                                                                                  |
| `Locked`            | Bài vẫn đọc được nhưng không thể vote hoặc thêm bình luận. Dùng cho thông báo quản trị hoặc khi tác giả chủ động khóa tương tác                                                                 |
| `Deleted`           | Soft delete; chỉ tác giả và QTV/Admin có quyền phù hợp còn xem được trong thời gian lưu giữ. Có thể khôi phục qua khiếu nại; nội dung/media đủ điều kiện được purge sau 30 ngày theo mục 1.6.13 |

| Trạng thái kiểm duyệt | Ý nghĩa và hành vi                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `Clean`               | Không có vụ việc kiểm duyệt đang mở                                                                                           |
| `Reported`            | Tổng trọng số report đạt ngưỡng hoặc hệ thống phát hiện tín hiệu rác; tạo mục trong hàng chờ nhưng không tự động xóa/khóa bài |
| `Under_Review`        | QTV/Admin đã nhận xử lý vụ việc                                                                                               |
| `Resolved`            | Đã có quyết định; lịch sử vụ việc được giữ để audit                                                                           |

Bài `Reported/Under_Review` vẫn đọc và tương tác được nếu trạng thái xuất bản còn là `Published`, nhằm tránh report hàng loạt trở thành công cụ kiểm duyệt tự động. Bài bị loại khỏi Trending cho tới khi vụ việc được giải quyết; QTV/Admin có thể chủ động `Locked` hoặc `Deleted` nếu mức độ khẩn cấp yêu cầu.

Quy tắc khóa tương tác:

- Tác giả có thể lock/unlock bài `Published` của mình; mọi lần đổi trạng thái được ghi lịch sử.
- Nếu QTV/Admin khóa bài vì thông báo hoặc kiểm duyệt, tác giả không thể tự mở. Chỉ người có quyền `post:lock` trong scope tương ứng hoặc Admin mới override.
- Lock không làm bài biến mất và không đổi moderation status; nó chỉ chặn vote/bình luận mới. Dữ liệu tương tác cũ vẫn đọc được.
- Server kiểm tra trạng thái ngay khi ghi vote/comment để tránh request đồng thời lọt qua sau khi UI đã bị khóa.

Luồng tạo bài và lưu nháp dùng chung editor, validation và upload media. Điểm khác biệt quyết định use case là hành động cuối và trạng thái server:

- “Lưu nháp” tạo/cập nhật `Draft` và dừng tại đó.
- “Đăng bài” từ editor hoặc từ một `Draft` chuyển bài sang `Reviewing` đối với LV1–LV4.
- LV5 có đặc quyền đăng thẳng `Published` mà không qua hàng chờ duyệt.
- Backend xác định level và trạng thái đích; client không được tự khai báo quyền bỏ qua duyệt.

Quy tắc phiên bản chỉnh sửa:

- Khi tác giả sửa một bài đang `Published`, phiên bản công khai hiện tại vẫn hiển thị.
- Nội dung sửa được đóng gói thành một revision/bản nháp riêng để QTV xem và duyệt.
- Nếu revision đã chờ duyệt mà tác giả sửa lại, bản mới ghi đè revision đang chờ và cập nhật thời gian xếp hàng.
- Chỉ sau khi được duyệt, nội dung công khai mới được thay thế.
- QTV/Admin phải có Diff View chỉ rõ cấu trúc/nội dung thay đổi giữa bản public và revision.
- Mỗi lần chỉnh sửa/xét xử cần giữ lịch sử theo record riêng để truy vết.

### 1.6.3. Feed, tìm kiếm và hiển thị nội dung

- Chỉ bài `Published` xuất hiện trong feed và kết quả tìm kiếm công khai.
- Feed “Mới nhất” sắp xếp theo `published_at DESC, id DESC`; bài mới duyệt và revision vừa được duyệt dùng thời điểm xuất bản/áp dụng revision, không dùng `created_at` của bản nháp. Cursor chứa cặp `published_at + id` để phân trang ổn định.
- Mỗi lần tải lấy 15 bài và dùng cursor pagination.
- Infinite scroll nối 15 bài tiếp theo; pull-to-refresh xóa dữ liệu feed cũ và đặt lại cursor.
- Feed có thể lọc theo chuyên mục.
- Bài có cờ spoiler phải che mờ ảnh bìa và phần trích dẫn cho tới khi người dùng chủ động xem.
- Tìm kiếm trên tiêu đề, nội dung và tên tác giả; chỉ tìm trong bài `Published`.
- Bộ lọc nền gồm chuyên mục và thời gian đăng. Khi người dùng đang ở một chuyên mục, phạm vi tìm kiếm được giữ trong chuyên mục đó.
- Lịch sử từ khóa được lưu cục bộ và người dùng có thể xóa từng mục.

Trending áp dụng mô hình “hot ranking” có time decay, tách hai cửa sổ 24 giờ và 7 ngày:

- Chỉ xét bài `Published`, không bị soft-delete và không đang `Reported/Under_Review`.
- `Engagement = 5 × U + 1 × D + 2 × C`, trong đó `C` là số bình luận hợp lệ. Downvote có trọng số nhỏ để nội dung tranh luận vẫn có khả năng nổi lên nhưng không lấn át upvote.
- `TrendingScore = Engagement / (ageHours + 2)^1.5`.
- Chỉ lấy bài có `P >= 0.3` khi đã đủ ngưỡng vote tối thiểu; bài chưa đủ ngưỡng vẫn có thể xếp hạng bằng engagement nhưng không được ưu tiên hơn bài đã đủ tín hiệu.
- Sắp xếp `TrendingScore DESC, published_at DESC, id DESC`. Các hệ số và số mũ là cấu hình server để có thể tuning mà không phát hành lại app.
- Bài nổi bật do QTV/Admin tuyển chọn là luồng riêng, không sửa điểm Trending.

### 1.6.4. Soạn thảo, nháp và media

- Người dùng phải đăng nhập và không bị mute mới được soạn/gửi bài.
- “Lưu nháp” và “Đăng bài” dùng chung dữ liệu soạn thảo; lưu nháp là yêu cầu server lưu bài ở `Draft`, còn đăng bài yêu cầu chuyển sang trạng thái xuất bản tương ứng với level.
- Nháp server chỉ xuất hiện trong khu vực cá nhân của tác giả.
- Khi mất mạng hoặc rời màn hình đang soạn, ứng dụng phải auto-save local để chống mất dữ liệu.
- Không tạo nháp rác nếu cả tiêu đề và nội dung đều trống.
- Local draft lưu `draftId`, `baseVersion`, `updatedAt` và payload editor. Server draft là nguồn sự thật sau khi đồng bộ thành công.
- Khi có mạng lại, client gửi phiên bản với optimistic concurrency (`baseVersion`/ETag). Nếu server vẫn cùng version thì cập nhật bình thường.
- Nếu cả local và server đã thay đổi, client không tự ghi đè: giữ local thành “Bản khôi phục”, tải bản server và cho người dùng chọn giữ bản server, giữ bản local hoặc sao chép nội dung cần thiết. Không merge tự động rich text/media.
- Mỗi lần server lưu thành công tăng version; request lặp với cùng idempotency key không tạo thêm draft/media.
- Text và media phải tách biệt. Media tải lên object storage và được phân phối qua CDN.
- Giới hạn dung lượng, số lượng media và loại file lấy từ cấu hình hệ thống; giá trị mặc định nằm tại mục 1.6.12.
- Đơn khiếu nại cho phép tối đa 5 ảnh bổ sung.

### 1.6.5. Bình chọn và Gamification

- Người dùng không được vote nội dung của chính mình.
- Mỗi người dùng chỉ có một lựa chọn hiện hành trên mỗi đối tượng có thể vote.
- Chuyển từ upvote sang downvote phải thay thế lựa chọn cũ, không tạo hai record độc lập.
- UI áp dụng optimistic update và debounce trước khi gửi request.
- Nếu request thất bại, client phải hoàn tác hoặc đồng bộ lại từ server.
- Backend là nguồn sự thật cho tổng vote và điểm uy tín.
- Hành vi spam hoặc tài khoản có cờ hạn chế phải bị chặn/rate-limit.

Quy tắc tính điểm uy tín của một bài viết:

- `U`: số upvote; `D`: số downvote; `V = U + D`; tỷ lệ đồng thuận `P = U / V`.
- Ngưỡng mặc định là `VminPost = 10` cho bài và `VminComment = 5` cho bình luận; Admin có thể cấu hình. Khi chưa đủ ngưỡng, điểm của đối tượng tạm bằng 0 để tránh vài tài khoản tạo nhiễu. Khi đạt ngưỡng, hệ thống tính lại toàn bộ điểm từ `U/D`, không cộng dồn theo event.
- Nếu `P >= 0.3`, bài được coi là chủ đề nóng/tranh luận và có `Score = U × 5 + D × 1`. Downvote tạo một lượng điểm dương nhỏ vì đóng góp vào độ “nóng”. Ví dụ `U = 100`, `D = 100` thì `Score = 600`.
- Nếu `P < 0.3`, bài được coi là nội dung rác/bị tẩy chay và có `Score = U × 5 - D × 5`. Ví dụ `U = 5`, `D = 195` thì `Score = -950`.
- Bài được QTV/Admin tuyển chọn/ghim: cộng 100 điểm.
- Mỗi lần tác giả bị kết luận vi phạm: trừ 100 điểm.
- Người gửi báo cáo bị kết luận là báo cáo giả: trừ 100 điểm.
- Bình luận dùng cùng công thức nhưng chỉ đóng góp `floor(Score × 0.5)` vào điểm tài khoản để giảm động cơ spam bình luận.
- Điểm tài khoản là giá trị live, phản ánh lại các thay đổi vote, thưởng và phạt; server phải tính toán idempotent, không cộng/trừ trùng khi request được gửi lại.
- Tài khoản có tổng điểm âm vẫn thuộc LV1 nhưng hiển thị tên màu xám mờ kèm gạch ngang trắng và chịu giới hạn LV1.

Đặc quyền theo level:

| Level | Điểm tối thiểu |   Bài mới/ngày | Bình luận/ngày | Duyệt bài                   | Trọng số report | Quyền hiển thị khác        |
| ----- | -------------: | -------------: | -------------: | --------------------------- | --------------: | -------------------------- |
| LV1   |              0 |              1 |             20 | Hàng chờ thường             |               1 | Giới hạn chống spam cơ bản |
| LV2   |             50 |              3 |             60 | Hàng chờ thường             |               2 | Màu tên và huy hiệu        |
| LV3   |            500 |              5 |            100 | Ưu tiên                     |               5 | Màu tên và huy hiệu        |
| LV4   |          2.500 |             10 |            200 | Ưu tiên cao hơn LV3         |              10 | Màu tên và huy hiệu        |
| LV5   |          5.000 | Không giới hạn | Không giới hạn | Đăng thẳng, không chờ duyệt |              10 | Màu tên và huy hiệu        |

Giới hạn theo ngày và quyền bỏ qua duyệt phải được kiểm tra ở backend. Badge dùng key trung tính `LEVEL_2` đến `LEVEL_5`; nhãn, icon và màu là design token có thể đổi mà không ảnh hưởng nghiệp vụ.

Quota dùng cửa sổ trượt 24 giờ trong Redis thay vì reset theo múi giờ. Chỉ bài/bình luận được server chấp nhận mới tính quota; Draft và request validation thất bại không tính, còn nội dung đã đăng rồi tự xóa vẫn tính để chống lách giới hạn. Kiểm tra và tăng quota phải nguyên tử.

Level được kiểm tra tại thời điểm request. Bài đã vào hàng chờ giữ `submittedLevel` và mức ưu tiên tại lúc gửi để tránh thứ tự thay đổi liên tục; các request mới dùng level hiện hành. Khi role/level bị giảm vì xử phạt, quyền nhạy cảm như đăng thẳng phải bị thu hồi ngay.

### 1.6.6. Bình luận

- Chỉ người dùng đã đăng nhập mới được bình luận.
- Bài phải đang công khai và cho phép tương tác.
- Bình luận hiển thị theo danh sách; mỗi bình luận có thể mở cây reply nhưng độ sâu tối đa là 4 cấp.
- Người dùng có thể trích dẫn một bình luận khác trong cùng cấp khi viết bình luận/reply.
- Phân trang mặc định lấy 20 bình luận gốc bằng cursor; mỗi nhánh tải lười 10 reply/lần. Cursor luôn có khóa phụ `id` để tránh trùng/mất item.
- Record reply giữ `parentId`; quote giữ `quotedCommentId`, không lưu bản sao vĩnh viễn của nội dung đã trích dẫn. Khi render, hệ thống lấy đoạn trích hiện tại; nếu nguồn bị xóa/ẩn thì hiện `[Bình luận được trích dẫn không còn khả dụng]`.
- Nội dung không được rỗng.
- Bình luận có thể gắn cờ spoiler.
- Nếu bình luận đích bị xóa trong lúc đang trả lời, server từ chối tạo reply và client hiển thị lỗi phù hợp.
- Xóa bình luận là soft delete: nội dung/media bị ẩn ngay. Nếu có reply, giữ tombstone `[Bình luận đã bị xóa]` để bảo toàn cây; nếu không có reply, record vẫn được giữ nội bộ đến hết thời hạn phục hồi rồi mới purge.

### 1.6.7. Báo cáo, xử phạt và khiếu nại

- Mỗi báo cáo nhắm tới một bài viết hoặc bình luận, có ít nhất một lý do và có thể có mô tả.
- Mỗi tài khoản chỉ được report một lần trên cùng một đối tượng; không tạo report trùng dù report trước đã được gom nhóm.
- Mỗi report đóng góp trọng số theo level người gửi: LV1 = 1, LV2 = 2, LV3 = 5, LV4/LV5 = 10.
- Khi tổng trọng số report của một đối tượng đạt ngưỡng Admin cấu hình, mặc định là 50, bài chuyển `Reported`/đối tượng được đưa vào hàng chờ vi phạm.
- Nội dung có tỷ lệ đồng thuận `P < 0.3` sau khi đủ ngưỡng vote tối thiểu cũng được coi là tín hiệu nội dung rác để đưa vào hàng chờ. Cơ chế chống thao túng bằng vote/report vẫn áp dụng.
- Hàng chờ gom nhóm report theo đối tượng và hiển thị mức độ nghiêm trọng theo từng loại vi phạm.
- Admin/QTV có thể: trả bài về `Published`, ép bật spoiler, soft-delete nội dung, hoặc mute người dùng 3/7/30 ngày kèm gỡ bài.
- Nếu nội dung được xuất bản lại, hệ thống tạo một record lịch sử xử lý mới, gồm quyết định và đánh giá của người kiểm duyệt.
- Nếu report bị kết luận là giả, Admin/QTV có thể dùng hành động “Báo cáo giả” để trừ 100 điểm uy tín của người report.
- Lịch sử vi phạm và cách xử lý phải được lưu trên tài khoản khi hình phạt áp dụng tới người dùng.
- Tài khoản vi phạm quá nhiều có thể bị khóa kèm lý do; người dùng được khiếu nại trong vòng 30 ngày.
- Quyết định xử phạt phải lưu lịch sử và gửi thông báo có lối vào khiếu nại.
- Một quyết định xử phạt chỉ có tối đa một đơn khiếu nại đang chờ xử lý.
- Khi chấp nhận khiếu nại, hệ thống hoàn tác hình phạt có thể hoàn tác; khi từ chối, phải giữ hình phạt và gửi lý do.
- Xử lý đồng thời phải phát hiện record đã được QTV khác xử lý và không áp dụng quyết định lần hai.

Taxonomy và ma trận mặc định, lấy cảm hứng từ các community platform phổ biến:

| Nhóm vi phạm                                             |   Mức mặc định | Hướng xử lý mặc định                                             |
| -------------------------------------------------------- | -------------: | ---------------------------------------------------------------- |
| `UNMARKED_SPOILER`, `OFF_TOPIC`                          |           Thấp | Ép spoiler/chuyển vùng nếu hỗ trợ, cảnh cáo; tái phạm mới gỡ bài |
| `SPAM`, `SELF_PROMOTION`, `MISINFORMATION`               |     Trung bình | Gỡ nội dung, 1–2 điểm vi phạm; tái phạm mute 3 ngày              |
| `HARASSMENT`, `HATE`, `NSFW`, `GRAPHIC_VIOLENCE`         |            Cao | Gỡ nội dung, 3 điểm vi phạm, mute 7 hoặc 30 ngày                 |
| `SCAM`, `PHISHING`, `IMPERSONATION`, đe dọa đáng tin cậy |   Nghiêm trọng | Gỡ ngay, 5 điểm vi phạm, khóa tạm để Admin xem xét               |
| `COPYRIGHT`, `OTHER`                                     | Xử lý thủ công | Yêu cầu bằng chứng/lý do và quyết định của người kiểm duyệt      |

Điểm vi phạm tồn tại trong cửa sổ trượt 90 ngày: từ 3 điểm đề xuất mute 3 ngày, 5 điểm mute 7 ngày, 8 điểm mute 30 ngày, 10 điểm khóa tài khoản. Vi phạm nghiêm trọng có thể khóa tạm ngay, không cần chờ đủ điểm. Đây là default policy có thể cấu hình; quyết định cuối cùng vẫn được ghi thành moderation action có lý do.

- QTV có thể cảnh cáo, gỡ nội dung và mute tối đa 30 ngày trong scope được giao; chỉ Admin được khóa vĩnh viễn, mở khóa hoặc xử lý tài khoản QTV/Admin.
- Người kiểm duyệt không được tự xử lý nội dung/report/khiếu nại mà mình là tác giả, người report hoặc người ra quyết định bị khiếu nại; hệ thống phải phát hiện conflict of interest.
- Khi khiếu nại được chấp nhận, hệ thống hoàn tác trạng thái nội dung/hình phạt, gỡ điểm vi phạm và hoàn lại điểm uy tín đã trừ bằng một compensating record, không sửa/xóa audit cũ.
- “Báo cáo giả” chỉ áp dụng khi có bằng chứng lạm dụng cố ý; một report bị bác bỏ đơn thuần không tự động làm người report mất điểm.

### 1.6.8. Danh mục, thẻ và bài nổi bật

- Tên chuyên mục không được trùng.
- Chuyên mục có thể là chuyên mục gốc hoặc có một chuyên mục cha; một chuyên mục cha có thể có nhiều chuyên mục con. Không cho phép tự làm cha hoặc tạo chu trình trong cây chuyên mục.
- Admin có thể thay đổi chuyên mục cha và thứ tự hiển thị. Chuyên mục cha phải còn hoạt động; việc di chuyển phải cập nhật cấu trúc menu nhất quán.
- Không xóa chuyên mục đang có bài mà không chọn chuyên mục đích; phải chuyển toàn bộ bài trước rồi mới xóa.
- Không xóa chuyên mục đang có chuyên mục con nếu chưa chuyển các chuyên mục con sang cha mới hoặc cấp gốc.
- Tên thẻ không được trùng.
- Xóa thẻ chỉ gỡ liên kết thẻ khỏi bài, không xóa bài.
- Chỉ bài `Published` mới được đánh dấu nổi bật; danh sách tuyển chọn được tổ chức theo từng route/chủ đề.
- Mặc định mỗi route/chủ đề có tối đa 5 bài nổi bật. Khi vượt giới hạn, hệ thống tự gỡ bài được đánh dấu lâu nhất trong cùng route.
- Giới hạn là cấu hình động; thay đổi không xóa bài, chỉ điều chỉnh cờ nổi bật theo thứ tự ghim.

### 1.6.9. Phiên đăng nhập và bảo mật

- Access token là JWT ký bất đối xứng, TTL mặc định 15 phút. Claim tối thiểu gồm `iss`, `aud`, `sub`, `iat`, `nbf`, `exp`, `jti`, `sessionId` và `permissionVersion`; không nhét toàn bộ hồ sơ vào token.
- API kiểm tra chữ ký, issuer, audience, thời gian, session/account status và quyền ARS. API quản trị luôn đối chiếu role/scope hiện hành từ cache/server, không chỉ tin role trong token.
- Refresh token là chuỗi ngẫu nhiên opaque, không phải JWT stateless; chỉ bản hash được lưu server. Thời hạn không hoạt động mặc định 30 ngày, thời hạn tuyệt đối 90 ngày.
- Mỗi lần refresh phải rotation: token cũ bị vô hiệu, token mới thuộc cùng `tokenFamily`. Nếu token cũ bị dùng lại, thu hồi toàn bộ family, xóa phiên trên thiết bị và yêu cầu đăng nhập lại. Cách này tuân theo [OAuth 2.0 Security BCP — RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700).
- Android chỉ lưu refresh token trong Expo SecureStore; access token giữ trong memory và được xin lại khi app khởi động. Không lưu token trong AsyncStorage hoặc log/crash report.
- Client chỉ cho phép một request refresh tại một thời điểm; các request 401 khác chờ cùng kết quả. Refresh thất bại thì xóa credential cục bộ, reset auth state và về màn hình đăng nhập.
- Logout phiên hiện tại thu hồi token family của thiết bị đó; “Đăng xuất mọi thiết bị”, đổi mật khẩu, xóa tài khoản, đổi role hoặc khóa tài khoản thu hồi mọi session của tài khoản.
- OAuth Google/Apple dùng Authorization Code + PKCE qua browser/system authentication session, không dùng implicit flow hoặc WebView nhúng, theo [RFC 8252](https://www.rfc-editor.org/info/rfc8252/). `state`, PKCE verifier và nonce phải được kiểm tra một lần.
- Passkey challenge là ngẫu nhiên, dùng một lần, có TTL ngắn và gắn với account/session intent; server kiểm tra origin/RP ID, counter hoặc cơ chế chống replay tương ứng.
- Quên mật khẩu luôn trả thông báo trung tính kiểu “Đã gửi mã OTP”, bất kể email có tồn tại, nhằm tránh dò tài khoản.
- Nhập sai mật khẩu cũ quá 5 lần khóa tính năng đổi mật khẩu trong 1 giờ.
- Secret/token không xuất hiện trong URL. Mọi auth endpoint bắt buộc TLS; lỗi trả mã nghiệp vụ chung, log nội bộ không ghi raw token/OTP.

### 1.6.10. Ma trận quyền ARS

Hệ thống deny-by-default. Quyền có dạng `resource:action` và đi kèm một trong ba scope: `OWN`, `CATEGORY:{id}` hoặc `GLOBAL`.

| Resource          | User                                                 | QTV                                                                           | Admin                                                                            |
| ----------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Bài viết          | `create`; `read/update/delete/lock` với `OWN`        | `read/review/hide/restore/feature/lock` trong `CATEGORY` được giao            | Toàn bộ action ở `GLOBAL`                                                        |
| Bình luận         | `create`; `read/update/delete` với `OWN`             | `read/hide/delete` trong `CATEGORY` được giao                                 | Toàn bộ action ở `GLOBAL`                                                        |
| Report            | `create/read-status` với `OWN`                       | `read/claim/resolve` trong `CATEGORY` được giao                               | Toàn bộ action ở `GLOBAL`                                                        |
| Khiếu nại         | `create/read` với `OWN`                              | `read/resolve` trong scope, trừ conflict of interest                          | Toàn bộ action, trừ conflict of interest                                         |
| Hồ sơ/tài khoản   | `read-public`; `update/delete` với `OWN`             | `read-moderation/warn/mute` cho vụ việc thuộc scope; không tác động QTV/Admin | `read/update/lock/unlock` ở `GLOBAL`; không tự đổi role hoặc đổi Admin ngang cấp |
| Chuyên mục/thẻ    | `read`                                               | `read`                                                                        | `create/update/delete/manage`                                                    |
| Role/quyền        | Không                                                | Không                                                                         | `role:assign/revoke`, trừ chính mình và Admin ngang cấp                          |
| Cấu hình hệ thống | Không                                                | `read` phần cần cho kiểm duyệt                                                | `config:read/update`                                                             |
| Audit log         | Chỉ lịch sử của bản thân được công khai qua use case | Đọc action do mình thực hiện và vụ việc trong scope                           | Đọc toàn bộ; không ai được sửa/xóa qua API nghiệp vụ                             |

Khách chỉ có quyền đọc tài nguyên công khai và thực hiện auth. Mọi thay đổi quyền tăng `permissionVersion`, thu hồi session khi cần và làm cache quyền mất hiệu lực ngay.

### 1.6.11. Thông báo

- Hệ thống hỗ trợ push notification qua FCM và thông báo in-app trên mobile.
- In-app notification được tạo cho reply/mention, kết quả duyệt bài, xử phạt, khiếu nại, thay đổi bảo mật và thông báo quản trị.
- Push mặc định bật cho reply/mention, kết quả duyệt/phạt/khiếu nại, đăng nhập bất thường và thông báo quản trị quan trọng. Like/vote đơn lẻ không push để tránh spam.
- Tác giả nhận thông báo gộp khi bài đạt mốc upvote hoặc bình luận 10, 100 và 500; mỗi mốc/chỉ số chỉ gửi một lần, kể cả số lượng sau đó giảm rồi tăng lại.
- Thông báo bảo mật, khóa tài khoản và thay đổi quyền không thể opt-out. Người dùng có thể tắt push cho tương tác, milestone và thông báo cộng đồng; in-app vẫn được lưu.
- Bài mới trong chuyên mục ban quản trị chỉ push toàn hệ thống khi được đánh dấu `important`; bài thường chỉ xuất hiện in-app/feed.
- Payload push chỉ mang dữ liệu định tuyến tối thiểu; ứng dụng tải lại dữ liệu có quyền từ backend khi người dùng mở thông báo.
- Bản ghi thông báo in-app lưu payload có cấu trúc để hiển thị và điều hướng; payload không được chứa secret hoặc dữ liệu nhạy cảm không cần thiết.
- Deep link dùng `type + resourceId`, không dùng URL tùy ý từ payload. Nếu tài nguyên đã bị xóa hoặc người dùng mất quyền, mở màn hình fallback an toàn.
- Inbox phân trang bằng cursor, hỗ trợ read/unread và “đánh dấu tất cả đã đọc”. Giữ notification 90 ngày; tác vụ nền xóa record cũ. Device token FCM hỏng/không còn đăng ký phải bị loại bỏ.
- Sự kiện thông báo được phát qua transactional outbox để việc ghi nghiệp vụ và phát notification nhất quán; worker retry idempotent, không gửi trùng cùng `eventId + recipientId`.

### 1.6.12. Dashboard mobile và quản lý tài nguyên

- Dashboard QTV/Admin là giao diện gọn nhẹ trong ứng dụng mobile Android.
- Dashboard có số liệu tổng quan như số người dùng và tỷ lệ tài khoản đạt từng huy hiệu/level trên tổng người dùng.
- Tab cấu hình cho phép điều chỉnh giới hạn dung lượng, số media trên bài viết/bình luận, ngưỡng vote, ngưỡng report, số bài nổi bật và thông báo/lịch bảo trì.
- Cấu hình có hiệu lực từ server, có validation, audit log và không tin giá trị do client tự gửi.

Giá trị mặc định cho min scope:

| Ngữ cảnh                   | Giới hạn mặc định                                                      |
| -------------------------- | ---------------------------------------------------------------------- |
| Avatar                     | 1 ảnh JPEG/PNG/WebP, tối đa 5 MB                                       |
| Bài viết                   | Tối đa 10 media; ảnh tối đa 10 MB/file; tối đa 1 video MP4/MOV, 200 MB |
| Bình luận                  | Tối đa 1 ảnh JPEG/PNG/WebP, 5 MB; chưa hỗ trợ video                    |
| Khiếu nại                  | Tối đa 5 ảnh, 10 MB/file                                               |
| Bài nổi bật                | Tối đa 5 bài trên mỗi route/chủ đề                                     |
| Ngưỡng công thức uy tín    | 10 vote cho bài, 5 vote cho bình luận                                  |
| Ngưỡng vào hàng chờ report | Tổng trọng số 50                                                       |

Luồng media:

1. Client xin upload intent; backend kiểm tra quyền/quota rồi cấp presigned URL có TTL 10 phút và object key ngẫu nhiên dưới prefix tạm.
2. Client upload trực tiếp lên R2, không truyền file lớn xuyên qua Spring Boot.
3. Client gọi finalize; backend kiểm tra kích thước, MIME khai báo, magic bytes, checksum và object tồn tại rồi mới tạo media record `ACTIVE` liên kết với nội dung.
4. Upload chưa finalize bị lifecycle rule xóa sau 24 giờ; multipart upload bỏ dở bị hủy sau 1 ngày. [Cloudflare R2 Object Lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/) hỗ trợ rule theo prefix, phù hợp cho vùng tạm.
5. Media không được dùng chung bằng cách copy raw object key tùy ý. Mỗi quan hệ phải được server ghi nhận; chỉ xóa object khi không còn reference hợp lệ.

### 1.6.13. Retention, soft delete và xóa media

- Bài/bình luận bị xóa được ẩn công khai ngay và chuyển soft-delete trong 30 ngày. Trong thời gian này chỉ tác giả và QTV/Admin có quyền phù hợp xem/khôi phục.
- Hết 30 ngày và không có khiếu nại/hold đang mở, job purge xóa body nhạy cảm cùng media không còn reference. Tombstone tối thiểu (`id`, trạng thái, timestamps) được giữ nếu cần bảo toàn cây bình luận, khóa ngoại hoặc audit.
- Xóa tài khoản giữ bài/bình luận công khai dưới tác giả `[Tài khoản đã xóa]`, nhưng vô danh hóa PII và xóa avatar/media hồ sơ vào ngày thứ 31 như UC007.
- Media delete dùng transactional outbox: database đánh dấu `PENDING_DELETE`, worker xóa object gốc và derivative trên R2, purge cache/CDN rồi đánh dấu `DELETED`. Job phải idempotent và retry exponential; lỗi R2 không làm transaction nghiệp vụ giả vờ thành công hoàn toàn.
- Orphan sweeper chạy định kỳ để tìm media tạm quá hạn hoặc object `ACTIVE` không còn reference. Không xóa chỉ dựa trên tên file do client cung cấp.
- Audit log và moderation decision giữ tối thiểu 12 tháng; người dùng không thể sửa/xóa qua API. Snapshot phục vụ khiếu nại được bảo vệ như dữ liệu kiểm duyệt và purge theo cùng retention sau khi vụ việc đóng.
- Backup có retention tối đa 30 ngày; dữ liệu đã purge có thể còn trong backup mã hóa cho tới khi backup hết hạn nhưng không được khôi phục vào production trừ quy trình disaster recovery.

## 1.7. Yêu cầu phi chức năng

### Hiệu năng và khả năng chịu tải

- API lõi của bảng tin (UC008) phải có response time dưới 200 ms ở phân vị P95 trong điều kiện tải được định nghĩa khi kiểm thử.
- Danh sách nhiều ảnh/video không được gây memory leak.
- Ứng dụng không được crash do OOM khi người dùng cuộn liên tục qua ít nhất 100 bài.
- Feed dùng cursor pagination và tải từng lô 15 bài.

### Bảo mật và toàn vẹn dữ liệu

- Các thao tác tạo điểm uy tín như vote, đăng bài và bình luận phải có rate limiting/anti-spam.
- Mặc định API ghi nghiệp vụ giới hạn 5 request/giây/tài khoản và 10 request/giây/IP; API đọc công khai 60 request/phút/IP; tài khoản đăng nhập 120 request/phút. Giá trị lưu trong cấu hình/Redis và có thể tuning.
- Login sai giới hạn 5 lần/15 phút trên cặp account + IP; gửi OTP tối đa 3 lần/15 phút/email và 10 lần/giờ/IP. Phản hồi không tiết lộ email có tồn tại.
- Business quota bài/bình luận, giới hạn report duy nhất và rate limit kỹ thuật được kiểm tra độc lập; đạt một giới hạn là từ chối request với `retryAfter` phù hợp.
- Client không phải nguồn tin cậy cho quyền hạn hay kết quả Gamification.
- API nhạy cảm phải kiểm tra quyền kép ở server và ghi audit log khi phù hợp.
- Quy trình xóa tài khoản phải thực hiện thời gian ân hạn 30 ngày, vô danh hóa và bảo toàn liên kết dữ liệu.

### Khả dụng và khả năng phục hồi

- Vote sử dụng optimistic UI để phản hồi tức thì.
- Nháp phải auto-save cục bộ để chịu được mất mạng, ứng dụng bị đóng hoặc thiết bị hết pin.
- Các thao tác optimistic phải có chiến lược rollback/reconcile khi server từ chối.
- Màn hình danh sách phải có loading, empty state, lỗi và retry phù hợp.

### Bảo trì và kiểm toán

- Mọi quyết định của Admin/QTV như duyệt/từ chối bài, xử phạt, thay đổi role và cấu hình phải có audit log.
- Audit log tối thiểu chứa: người thực hiện, thời điểm, hành động, tài nguyên, giá trị trước và giá trị sau ở dạng dữ liệu có cấu trúc, cùng lý do nếu có.
- Audit log là nguồn sự thật cho điều tra và xử lý khiếu nại; người dùng thông thường không được sửa/xóa.
- Text và media được tách biệt; media đặt trên R2/object storage và phân phối qua CDN.
- Thay đổi schema database được quản lý bằng Flyway.

## 1.8. Yêu cầu UX chung

- Giao diện ưu tiên thiết bị di động và hỗ trợ safe area.
- Các hành động bất thuận nghịch hoặc nhạy cảm phải có bước xác nhận và thông báo hậu quả.
- Các trạng thái bị khóa, từ chối, xử phạt hoặc chờ xóa phải giải thích được lý do và thời hạn nếu dữ liệu có sẵn.
- Spoiler không được lộ qua thumbnail/trích dẫn trước khi người dùng chủ động mở.
- Các hàng chờ quản trị cần hiển thị trạng thái hiện hành và xử lý tình huống dữ liệu vừa bị tác nhân khác thay đổi.
- Thông báo thành công không được che giấu lỗi đồng bộ thực tế; server vẫn là nguồn sự thật.

## 1.9. Mười module nghiệp vụ

Đây là ranh giới domain theo `chitiet.docx`. Một use case có thể chạm nhiều module; cột use case chỉ nêu các UC liên quan trực tiếp, không thể hiện quan hệ sở hữu độc quyền.

| Module                          | Phạm vi                                                                                   | Use case liên quan                               |
| ------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| M01 — Quản lý Định danh         | Đăng ký/đăng nhập, mật khẩu, JWT/OAuth/Passkey, RBAC theo ARS, tài khoản và role          | UC001–UC004, UC027–UC028                         |
| M02 — Quản lý Hồ sơ             | Thông tin cá nhân, level/huy hiệu, mô tả và lịch sử hoạt động/vi phạm                     | UC005–UC007                                      |
| M03 — Quản lý Nội dung          | Tạo, nháp, đăng, sửa, state machine, spoiler, lịch sử, Diff View, duyệt và bài tuyển chọn | UC010–UC012, UC017–UC018, UC025                  |
| M04 — Quản lý Phân loại         | Khu vực/chuyên mục, thẻ và tổ chức route chủ đề                                           | UC023–UC024                                      |
| M05 — Quản lý Tương tác         | Vote, bình luận tối đa 4 cấp và quote                                                     | UC013–UC014                                      |
| M06 — Kiểm duyệt & An toàn      | Report có trọng số, hàng chờ, xử phạt, mute/khóa và khiếu nại                             | UC015–UC016, UC019–UC022                         |
| M07 — Gamification & Danh tiếng | Điểm live, level, giới hạn, huy hiệu, ưu tiên và đặc quyền                                | UC013, UC015, UC020, UC025; quy tắc xuyên module |
| M08 — Tìm kiếm & Khám phá       | Feed, tìm kiếm/bộ lọc và Trending 24 giờ/7 ngày                                           | UC008–UC009                                      |
| M09 — Hệ thống Thông báo        | Push/in-app cho tương tác, mốc bài viết, quyết định quản trị và thông báo chung           | Quy tắc xuyên nhiều UC                           |
| M10 — Quản lý Tài nguyên        | Media/object storage, giới hạn vận hành, cấu hình và Dashboard mobile                     | UC026 và quy tắc xuyên module                    |

## 1.10. Quyết định cần chủ dự án bổ sung

Các bài toán kỹ thuật/phổ biến đã có baseline trong tài liệu và không cần hỏi lại trước khi triển khai. Chỉ giữ các quyết định mang tính bản sắc sản phẩm hoặc chính sách cộng đồng Wuthering Waves:

| Mã      | Quyết định nghiệp vụ cần bổ sung                                                                               | Baseline dùng tạm                                                                                                            |
| ------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| BIZ-001 | Cây chuyên mục/thẻ chính thức cho Wuthering Waves                                                              | Dùng các nhóm tối thiểu: Thông báo, Thảo luận chung, Hướng dẫn/Build, Hỏi đáp, Lore, Fan Content và Off-topic                |
| BIZ-002 | Bộ Quy tắc cộng đồng chính thức và ví dụ cụ thể cho leak, spoiler, misinformation, quảng cáo/mua bán tài khoản | Dùng taxonomy và ma trận mặc định ở mục 1.6.7; QTV luôn phải ghi lý do, không tự động khóa vĩnh viễn nếu chưa có Admin duyệt |
| BIZ-003 | Tên gọi, icon, màu sắc và hình ảnh huy hiệu LV2–LV5 theo nhận diện Aora/Wuthering Waves                        | Dùng key trung tính `LEVEL_2`–`LEVEL_5` và design token tạm; không chặn backend/API                                          |

Ba mục này không chặn việc xây dựng nền tảng. Khi chủ dự án cung cấp quyết định, cập nhật cấu hình/nội dung hiển thị thay vì thay đổi kiến trúc lõi.

---

# PHẦN 2 — ĐẶC TẢ CHI TIẾT 28 USE CASE

Các use case dưới đây được nhóm theo luồng triển khai để dễ đọc; ranh giới 10 domain module chính thức nằm tại mục 1.9.

## Nhóm UC-A — Xác thực và mật khẩu

### UC001 — Đăng ký

- **Tác nhân:** Khách.
- **Kích hoạt:** Nhấn “Đăng ký”.
- **Tiền điều kiện:** Chưa có tài khoản tương ứng.
- **Luồng email/mật khẩu:**
  1. Hệ thống hiển thị form đăng ký.
  2. Khách nhập username, email, mật khẩu và gửi form.
  3. Hệ thống validate dữ liệu và gửi OTP qua email.
  4. Khách nhập OTP.
  5. Hệ thống xác thực OTP, tạo tài khoản `Active`, khởi tạo profile và đăng nhập/chuyển vào màn hình phù hợp.
- **Luồng OAuth Google/Apple:** Mở luồng cấp quyền của provider; nhận và xác minh thông tin provider; lấy email/avatar; nếu chưa có tài khoản thì tạo tài khoản không có mật khẩu cục bộ và lưu provider ID; sau đó tạo phiên.
- **Luồng Passkey:** Khách nhập email chưa tồn tại; server tạo challenge; thiết bị dùng sinh trắc học/PIN để tạo credential; server lưu public key gắn với tài khoản; sau đó tạo phiên.
- **Ngoại lệ:** Email đã tồn tại hoặc mật khẩu yếu; OTP sai/hết hạn; OAuth trả email đã tồn tại thì chuyển sang luồng liên kết tài khoản hiện hữu và thông báo rõ kết quả.
- **Hậu điều kiện:** Tài khoản được tạo và profile tồn tại; phiên hợp lệ được thiết lập nếu luồng cho phép.

### UC002 — Đăng nhập

- **Tác nhân:** Khách.
- **Kích hoạt:** Nhấn “Đăng nhập”.
- **Tiền điều kiện:** Đã có tài khoản.
- **Luồng email/mật khẩu:** Hiển thị form; khách nhập email/mật khẩu; server xác thực thông tin và trạng thái tài khoản; tạo phiên; điều hướng theo vai trò.
- **Luồng OAuth:** Xác thực với Google/Apple; server đối chiếu provider ID/email đã liên kết; tạo phiên khi hợp lệ.
- **Luồng Passkey:** Server gửi challenge; người dùng mở credential bằng sinh trắc học/PIN; server kiểm tra chữ ký bằng public key; tạo phiên khi hợp lệ.
- **Ngoại lệ:**
  - Sai thông tin: trả lỗi chung, không lộ chi tiết nhạy cảm.
  - `Banned`: không tạo phiên; hiển thị lý do và thời hạn nếu có.
  - `Pending_Deletion`: không tạo phiên ngay; hiển thị số ngày còn lại và lựa chọn khôi phục hoặc thoát về chế độ Khách.
- **Hậu điều kiện:** Phiên làm việc hợp lệ được thiết lập hoặc yêu cầu bị từ chối có lý do phù hợp.

### UC003 — Đăng xuất

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Chọn “Đăng xuất” trong tài khoản/cài đặt.
- **Tiền điều kiện:** Có phiên hợp lệ.
- **Luồng chính:** Hiển thị xác nhận; người dùng đồng ý; server thu hồi token family/session của thiết bị hiện tại; client xóa refresh token trong SecureStore và access token trong memory; đưa ứng dụng về Trang chủ ở chế độ Khách.
- **Luồng thay thế:** Chọn “Hủy” thì đóng popup và giữ nguyên phiên.
- **Hậu điều kiện:** Phiên hiện tại không còn được dùng để gọi API có xác thực.

### UC004 — Quản lý mật khẩu

- **Tác nhân:** Khách cho quên mật khẩu; Người dùng cho đổi mật khẩu.
- **Quên mật khẩu:** Nhập email; hệ thống luôn hiển thị phản hồi trung tính; nếu tài khoản phù hợp tồn tại thì gửi OTP; xác thực OTP; nhập và lưu mật khẩu mới; thu hồi các phiên cũ; yêu cầu đăng nhập lại.
- **Đổi mật khẩu:** Người dùng vào Cài đặt; nếu tài khoản có mật khẩu cục bộ thì nhập mật khẩu cũ và mật khẩu mới; server xác thực và cập nhật; thu hồi phiên theo chính sách.
- **Ngoại lệ:** OTP sai/hết hạn; mật khẩu mới không đạt chính sách; sai mật khẩu cũ quá 5 lần thì khóa chức năng đổi mật khẩu trong 1 giờ.
- **Hậu điều kiện:** Mật khẩu được cập nhật/khởi tạo an toàn; phiên cũ không tiếp tục có hiệu lực.

## Nhóm UC-B — Hồ sơ và vòng đời tài khoản

### UC005 — Xem thông tin cá nhân

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Mở tab Hồ sơ của mình hoặc bấm avatar/tên tài khoản khác.
- **Tiền điều kiện:** Tài khoản đích tồn tại.
- **Hồ sơ của mình:** Hiển thị dữ liệu công khai và vùng riêng tư như email, nút chỉnh sửa, trạng thái liên kết provider, level, điểm uy tín live, huy hiệu/danh hiệu, mô tả, lịch sử nháp, thống kê bài/upvote và lịch sử vi phạm/xử lý.
- **Hồ sơ người khác:** Chỉ hiển thị username/avatar/bio, level, huy hiệu/danh hiệu, điểm uy tín, thống kê đóng góp, danh sách bài và hoạt động công khai. Email, ngày sinh, nháp và dữ liệu vi phạm không công khai.
- **Ngoại lệ:** Tài khoản `Deleted` hiển thị không còn tồn tại; tài khoản bị khóa có thể hiển thị trạng thái/thời hạn theo chính sách riêng tư.
- **Hậu điều kiện:** Dữ liệu được hiển thị đúng ngữ cảnh và quyền xem.

### UC006 — Cập nhật thông tin cá nhân

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Nhấn “Chỉnh sửa hồ sơ”.
- **Tiền điều kiện:** Đang đăng nhập.
- **Luồng chính:** Tải dữ liệu hiện tại; người dùng sửa trường cho phép và gửi; hệ thống validate dữ liệu/media, cập nhật và tải lại hồ sơ; thông báo thành công. Khi thay avatar, media cũ chuyển `PENDING_DELETE` và được xóa theo mục 1.6.13 sau khi avatar mới finalize thành công.
- **Ràng buộc:** Username chỉ đổi một lần trong 30 ngày; email dùng luồng xác thực riêng; ngày sinh chỉ đặt một lần và muốn sửa phải qua hỗ trợ/Admin; avatar/bio không cooldown nhưng chịu rate limit.
- **Ngoại lệ:** Dữ liệu duy nhất bị trùng; sai regex/định dạng; media vượt giới hạn; tài khoản không còn quyền sửa.
- **Hậu điều kiện:** Hồ sơ mới được lưu và phản ánh nhất quán trên các màn hình.

### UC007 — Xóa và khôi phục tài khoản

- **Tác nhân:** Người dùng; Hệ thống ở bước xử lý định kỳ.
- **Kích hoạt:** Chọn “Yêu cầu xóa tài khoản”.
- **Tiền điều kiện:** Tài khoản `Active`, người dùng đang đăng nhập.
- **Luồng yêu cầu xóa:** Hiển thị cảnh báo và thời gian ân hạn 30 ngày; người dùng xác nhận đã hiểu; hệ thống yêu cầu xác thực lại bằng mật khẩu/OTP/Passkey; thành công thì chuyển `Pending_Deletion`, gửi email ngày dự kiến xử lý, thu hồi toàn bộ phiên và đăng xuất.
- **Luồng khôi phục:** Trong 30 ngày, thao tác đăng nhập hiển thị popup khôi phục; người dùng chọn khôi phục; hệ thống chuyển về `Active` và tạo phiên mới.
- **Luồng ngày thứ 31:** Tác vụ nền tìm tài khoản hết ân hạn; vô danh hóa PII/credential; xóa avatar R2; đổi username hiển thị thành `[Tài khoản đã xóa]`; chuyển `Deleted` bằng soft delete.
- **Ngoại lệ:** Xác thực lại thất bại thì hủy thao tác và gửi cảnh báo hoạt động khả nghi nếu phù hợp.
- **Hậu điều kiện:** Tài khoản được khôi phục hoặc được vô hiệu hóa/vô danh hóa mà không làm gãy nội dung cũ.

## Nhóm UC-C — Bảng tin và khám phá

### UC008 — Xem danh sách bài viết

- **Tác nhân:** Khách; Người dùng kế thừa quyền này.
- **Kích hoạt:** Mở ứng dụng/Trang chủ hoặc chọn chuyên mục.
- **Luồng chính:** Truy vấn bài `Published`; sắp xếp mới nhất giảm dần; lấy 15 bài đầu và cursor; hiển thị danh sách; che thumbnail/trích dẫn nếu có spoiler.
- **Theo chuyên mục:** Thêm điều kiện `category_id`, giữ quy tắc trạng thái/sắp xếp/phân trang.
- **Infinite scroll:** Khi gần cuối danh sách, dùng cursor hiện tại lấy 15 bài tiếp và nối vào danh sách.
- **Pull-to-refresh:** Xóa cache hiển thị hiện tại, đặt lại cursor và lấy 15 bài mới nhất.
- **Khám phá/Trending:** Người dùng có thể chuyển sang luồng nội dung nổi bật trong 24 giờ hoặc 7 ngày; server áp dụng công thức time-decay ở mục 1.6.3.
- **Ngoại lệ:** Không có dữ liệu thì hiển thị empty state “Hiện chưa có bài viết nào”.
- **Hậu điều kiện:** Danh sách sẵn sàng để mở chi tiết; người đăng nhập có thể tương tác theo quyền.

### UC009 — Tìm kiếm nội dung theo bộ lọc

- **Tác nhân:** Khách; Người dùng kế thừa quyền này.
- **Kích hoạt:** Mở màn hình/ô tìm kiếm.
- **Luồng chính:** Hiển thị lịch sử gần đây; người dùng nhập từ khóa; client debounce trước khi gọi API; server tìm trên tiêu đề, nội dung và tên tác giả của bài `Published`; giới hạn theo chuyên mục hiện tại nếu có; hiển thị kết quả và lưu từ khóa cục bộ.
- **Bộ lọc nâng cao:** Chọn chuyên mục khi ở Trang chủ và thời gian đăng; server kết hợp toàn bộ điều kiện.
- **Luồng phụ:** Người dùng có thể xóa từng từ khóa lịch sử khỏi local storage.
- **Ngoại lệ:** Không có kết quả thì hiển thị empty state và gợi ý đổi từ khóa/bộ lọc.
- **Hậu điều kiện:** Chỉ nội dung công khai phù hợp điều kiện được hiển thị.

## Nhóm UC-D — Soạn thảo và vòng đời bài viết

### UC010 — Lưu bài viết nháp

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Nhấn “Lưu nháp” hoặc rời màn hình khi đang soạn.
- **Tiền điều kiện:** Đang đăng nhập, không bị mute.
- **Lưu server:** Người dùng soạn nội dung trong cùng editor dùng để đăng bài; nhấn lưu; hệ thống validate mức tối thiểu, tạo/cập nhật bài ở `Draft`; thông báo “Đã lưu nháp”. Draft chỉ xuất hiện trong khu vực cá nhân của tác giả.
- **Auto-save offline:** Khi mất mạng/rời màn hình/ứng dụng gián đoạn, client lưu toàn bộ trạng thái editor vào storage cục bộ; hiển thị toast; khi có mạng lại thì gợi ý đồng bộ.
- **Ngoại lệ:** Nếu tiêu đề và nội dung đều trống thì không tạo record nháp.
- **Hậu điều kiện:** Nháp tồn tại local hoặc server và có thể mở lại.

### UC011 — Đăng bài viết mới

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Nhấn “Đăng bài” từ editor hoặc quản lý nháp.
- **Tiền điều kiện:** Đang đăng nhập, không bị mute, chưa vượt quota bài/ngày của level hiện hành; dữ liệu bắt buộc hợp lệ.
- **Luồng chính:**
  1. Người dùng soạn bài mới hoặc mở lại một `Draft` đã được server lưu hộ.
  2. Người dùng hoàn thiện tiêu đề, nội dung, chuyên mục, thẻ/spoiler và media rồi nhấn “Đăng bài”.
  3. Server validate dữ liệu, quota theo level, trạng thái tài khoản và giới hạn media.
  4. Với LV1–LV4, server chuyển bài sang `Reviewing`; thứ tự hàng chờ ưu tiên LV3 cao hơn LV1/LV2 và LV4 cao hơn LV3.
  5. Với LV5, server chuyển thẳng sang `Published`, không qua hàng chờ.
  6. Hệ thống thông báo rõ bài đang chờ duyệt hay đã xuất bản.
- **Ngoại lệ:** Thiếu trường bắt buộc; chuyên mục/thẻ không hợp lệ; media quá giới hạn/upload lỗi; vượt quota; bị mute; token hết hạn; level vừa thay đổi khiến quyền không còn hợp lệ.
- **Hậu điều kiện:** Bản ghi `Draft` được chuyển trạng thái thành công cùng các liên kết media, hoặc thao tác thất bại nguyên vẹn và người dùng có thể tiếp tục sửa/thử lại.

### UC012 — Chỉnh sửa bài viết

- **Tác nhân:** Người dùng là tác giả.
- **Kích hoạt:** Chọn “Chỉnh sửa” trên bài của mình.
- **Tiền điều kiện:** Đang đăng nhập, là chủ sở hữu và bài cho phép chỉnh sửa.
- **Luồng chính:** Tải nội dung hiện tại vào editor; người dùng sửa và gửi; hệ thống validate; tạo revision riêng trong hàng chờ, không đổi bài `Published`; thông báo nội dung sửa đang chờ duyệt.
- **Sửa revision đang chờ:** Tải revision thay vì bản public; lưu mới ghi đè revision và cập nhật thời gian xếp hàng.
- **Ngoại lệ:** Vi phạm validation/media limit; bài đã bị xóa/khóa; không còn quyền sở hữu; xung đột phiên bản.
- **Hậu điều kiện:** Revision ở hàng chờ; bản public cũ vẫn hoạt động đến khi revision được duyệt.

## Nhóm UC-E — Tương tác cộng đồng

### UC013 — Upvote/Downvote bài viết hoặc bình luận

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Nhấn Upvote hoặc Downvote.
- **Tiền điều kiện:** Đã đăng nhập; đối tượng còn hiển thị và cho phép tương tác; không phải nội dung của chính người vote.
- **Luồng chính:** UI cập nhật ngay; client debounce request; server kiểm tra quyền/trạng thái/rate limit, ghi lựa chọn, tính lại các biến `U`, `D`, `V`, `P`, điểm bài và điểm/level tài khoản theo mục 1.6.5; client nhận kết quả chuẩn.
- **Đổi lựa chọn:** Gỡ hiệu ứng lựa chọn cũ, áp dụng lựa chọn mới; server cập nhật cùng record logic thay vì cộng dồn hai vote.
- **Bỏ lựa chọn:** Nhấn lại nút đang chọn sẽ đưa vote về trạng thái không vote; server xóa/vô hiệu record hiện hành và tính lại tổng/điểm theo dữ liệu chuẩn.
- **Ngoại lệ:** Tự vote; bị hạn chế do spam; nội dung vừa bị xóa/khóa; request thất bại. Client rollback hoặc refetch khi server từ chối.
- **Hậu điều kiện:** Tổng vote và điểm uy tín nhất quán theo dữ liệu server.

### UC014 — Thêm bình luận

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Nhấn ô bình luận hoặc “Trả lời”.
- **Tiền điều kiện:** Đang đăng nhập; bài công khai và mở tương tác; người dùng không bị cấm chat.
- **Luồng chính:** Hiển thị composer và ngữ cảnh reply/quote; người dùng nhập nội dung, tùy chọn spoiler, rồi gửi; server validate, kiểm tra quota theo level và hạn chế tài khoản, lưu bình luận cùng quan hệ cha/quote; UI hiển thị bình luận mới. Cây reply không vượt quá 4 cấp và chỉ quote bình luận trong cùng cấp.
- **Ngoại lệ:** Nội dung trống; bình luận cha vừa bị xóa; cố tạo cấp thứ 5; quote sai cấp; bài vừa bị khóa; vượt quota/rate limit.
- **Hậu điều kiện:** Bình luận được lưu và xuất hiện đúng vị trí trong cây.

## Nhóm UC-F — Báo cáo và khiếu nại của người dùng

### UC015 — Báo cáo vi phạm

- **Tác nhân:** Người dùng.
- **Kích hoạt:** Chọn biểu tượng báo cáo trên bài/bình luận.
- **Tiền điều kiện:** Đã đăng nhập; đối tượng tồn tại.
- **Luồng chính:** Hiển thị danh sách lý do; người dùng chọn ít nhất một lý do, nhập mô tả tùy chọn và gửi; hệ thống validate, lưu báo cáo gắn với đối tượng và trọng số theo level (1/2/5/10/10); cập nhật tổng trọng số của nhóm; thông báo thành công.
- **Ngoại lệ:** Không chọn lý do; tài khoản đã report cùng đối tượng trước đó; đối tượng vừa bị xóa; hành vi spam/report bị rate-limit.
- **Hậu điều kiện:** Report được lưu và gom nhóm; khi tổng trọng số đạt ngưỡng cấu hình mặc định 50, đối tượng vào hàng chờ vi phạm. Report có thể bị kết luận giả và làm người gửi bị trừ 100 điểm.

### UC016 — Gửi đơn khiếu nại

- **Tác nhân:** Người dùng bị áp dụng quyết định xử phạt.
- **Kích hoạt:** Chọn “Khiếu nại/Giải trình” từ thông báo xử phạt hoặc nội dung bị khóa.
- **Tiền điều kiện:** Có quyết định xử phạt hợp lệ gắn với tài khoản/nội dung; còn quyền khiếu nại. Với tài khoản bị khóa, thời hạn khiếu nại là 30 ngày.
- **Luồng chính:** Hiển thị form; người dùng nhập lý do/mô tả, đính kèm tối đa 5 ảnh và gửi; hệ thống validate, lưu đơn liên kết với quyết định; thông báo thành công.
- **Ngoại lệ:** Nội dung giải trình trống; media không hợp lệ; đã có đơn cho cùng quyết định đang chờ.
- **Hậu điều kiện:** Đơn nằm trong hàng chờ khiếu nại.

## Nhóm UC-G — Duyệt nội dung

### UC017 — Xem hàng chờ duyệt bài

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Mở “Hàng chờ duyệt bài”.
- **Tiền điều kiện:** Đăng nhập và có quyền `post:review` trong scope phù hợp.
- **Luồng chính:** Truy vấn bài/revision `Reviewing`; xếp ưu tiên theo level (LV4 cao hơn LV3, LV3 cao hơn hàng chờ thường); hiển thị tiêu đề, tác giả, level, thời gian gửi, chuyên mục và loại “bài mới/chỉnh sửa”; người kiểm duyệt mở chi tiết. Revision chỉnh sửa phải có Diff View so với bản public.
- **Ngoại lệ:** Không có mục thì hiển thị empty state.
- **Hậu điều kiện:** QTV có đủ thông tin để duyệt hoặc từ chối.

### UC018 — Duyệt bài viết

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Chọn “Phê duyệt” hoặc “Từ chối” trên mục đang chờ.
- **Tiền điều kiện:** Mục còn ở hàng chờ và tác nhân có quyền `post:review` trong scope.
- **Phê duyệt:** Hệ thống cập nhật bài mới `Reviewing → Published`, hoặc áp dụng revision đã duyệt vào bản public; gỡ khỏi hàng chờ; ghi audit; gửi thông báo tác giả.
- **Từ chối:** Yêu cầu/cho phép nhập lý do theo chính sách; chuyển `Rejected` hoặc đóng revision; gỡ khỏi hàng chờ; ghi audit; thông báo tác giả.
- **Ngoại lệ:** Tác giả vừa xóa mục hoặc QTV khác đã xử lý; không ghi đè quyết định, báo dữ liệu không còn trong hàng chờ và refresh.
- **Hậu điều kiện:** Nội dung được công khai/cập nhật hoặc bị trả về có lịch sử quyết định.
- **Ghi chú:** Bài mới của LV5 không đi qua use case này vì được đăng thẳng `Published`; revision chỉnh sửa vẫn theo chính sách duyệt đã mô tả cho bài `Published`.

## Nhóm UC-H — Kiểm duyệt vi phạm và khiếu nại

### UC019 — Xem hàng chờ xử lý vi phạm

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Mở hàng chờ vi phạm trên Dashboard.
- **Tiền điều kiện:** Có quyền `report:read` trong scope phù hợp.
- **Luồng chính:** Lấy đối tượng đã đạt điều kiện vào hàng chờ; gom nhóm report theo bài/bình luận; hiển thị tổng trọng số, số report và mức nghiêm trọng theo loại; sắp xếp theo ưu tiên; mở chi tiết đối tượng và toàn bộ lý do.
- **Ngoại lệ:** Không có báo cáo thì hiển thị empty state.
- **Hậu điều kiện:** QTV có ngữ cảnh để ra quyết định.

### UC020 — Xử lý vi phạm

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Chọn “Xử lý” trên nhóm báo cáo.
- **Tiền điều kiện:** Nhóm báo cáo còn chờ; tác nhân có quyền `report:resolve` trong scope và không có conflict of interest.
- **Áp dụng quyết định:** Người kiểm duyệt chọn trả về `Published`, ép bật spoiler, soft-delete nội dung, hoặc mute tài khoản 3/7/30 ngày kèm gỡ bài; nhập severity, đánh giá và lý do. Hệ thống cộng điểm vi phạm theo ma trận 90 ngày, đề xuất/áp dụng ngưỡng mute hoặc khóa, cập nhật đối tượng/tài khoản, tạo record lịch sử, đóng nhóm báo cáo, ghi audit và gửi thông báo có quyền khiếu nại.
- **Bác bỏ/báo cáo giả:** Giữ hoặc trả nội dung về `Published`; có thể đánh dấu “Báo cáo giả” để trừ 100 điểm người report theo quyết định kiểm duyệt.
- **Ngoại lệ:** Thiếu lý do khi bắt buộc; đối tượng đã bị xóa; báo cáo đã được xử lý bởi QTV khác.
- **Hậu điều kiện:** Nhóm báo cáo được giải quyết đúng một lần và có dấu vết đầy đủ.

### UC021 — Xem hàng chờ khiếu nại

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Mở hàng chờ khiếu nại.
- **Tiền điều kiện:** Có quyền `appeal:read` trong scope phù hợp.
- **Luồng chính:** Lấy các đơn đang chờ; hiển thị danh sách; QTV mở một đơn; hệ thống hiển thị giải trình, ảnh bổ sung, quyết định xử phạt gốc và lịch sử/audit liên quan.
- **Ngoại lệ:** Không có đơn thì hiển thị empty state; tài nguyên gốc không còn thì vẫn ưu tiên hiển thị snapshot/lịch sử nếu retention cho phép.
- **Hậu điều kiện:** QTV có đủ bằng chứng để xử lý.

### UC022 — Xử lý đơn khiếu nại

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Chọn “Xử lý” trên đơn đang chờ.
- **Tiền điều kiện:** Đơn chưa được xử lý; tác nhân có quyền `appeal:resolve` và không phải người ra quyết định đang bị khiếu nại.
- **Chấp nhận:** QTV xác định phạt oan/không vi phạm; hệ thống đóng đơn, hoàn tác hình phạt có thể hoàn tác, ghi audit và thông báo người dùng.
- **Từ chối:** Yêu cầu nhập lý do; đóng đơn ở trạng thái từ chối, giữ nguyên hình phạt, ghi audit và thông báo lý do.
- **Ngoại lệ:** QTV khác vừa xử lý; hệ thống từ chối thao tác và refresh dữ liệu.
- **Hậu điều kiện:** Đơn được đóng đúng một lần; trạng thái hình phạt và thông báo nhất quán.

## Nhóm UC-I — Quản trị cấu trúc và nội dung nổi bật

### UC023 — Quản lý chuyên mục

- **Tác nhân:** Admin.
- **Kích hoạt:** Mở module Quản lý chuyên mục/Cấu trúc diễn đàn.
- **Tiền điều kiện:** Admin đã đăng nhập.
- **Tạo:** Nhập thông tin, chọn chuyên mục cha tùy chọn và vị trí hiển thị; validate tên duy nhất và quan hệ cha hợp lệ; lưu và cập nhật menu.
- **Sửa:** Tải dữ liệu hiện tại; sửa tên/mô tả/chuyên mục cha/thứ tự; từ chối tự làm cha hoặc tạo chu trình; validate và đồng bộ hiển thị.
- **Xóa:** Nếu có bài, bắt buộc chọn chuyên mục đích và chuyển toàn bộ bài trong một giao dịch. Nếu có chuyên mục con, phải chọn cha mới hoặc chuyển chúng lên cấp gốc trước khi xóa.
- **Ngoại lệ:** Trùng tên; chuyên mục cha/đích không hợp lệ; tạo chu trình; lỗi chuyển dữ liệu thì không được xóa dở dang.
- **Hậu điều kiện:** Cấu trúc cập nhật và không có bài mồ côi.

### UC024 — Quản lý thẻ

- **Tác nhân:** Admin.
- **Kích hoạt:** Mở module Quản lý thẻ.
- **Tiền điều kiện:** Admin đã đăng nhập.
- **Tạo:** Nhập tên/thông tin hiển thị; validate duy nhất; lưu và cung cấp cho form bài viết.
- **Sửa:** Sửa tên/màu; mọi bài dùng thẻ tự phản ánh dữ liệu mới.
- **Xóa:** Xác nhận; gỡ mọi liên kết bài–thẻ; xóa thẻ; không xóa bài.
- **Ngoại lệ:** Tên thẻ trùng hoặc dữ liệu không hợp lệ.
- **Hậu điều kiện:** Bộ thẻ được cập nhật nhất quán.

### UC025 — Thêm/gỡ bài đăng nổi bật

- **Tác nhân:** QTV hoặc Admin có quyền phù hợp.
- **Kích hoạt:** Chọn “Đánh dấu nổi bật/Ghim” hoặc “Bỏ đánh dấu”.
- **Tiền điều kiện:** Bài `Published`; tác nhân có quyền `post:feature` trong scope phù hợp.
- **Ghim:** Kiểm tra giới hạn theo route/chủ đề; đặt `is_featured = true`; cộng 100 điểm uy tín theo cơ chế idempotent; nếu vượt giới hạn thì gỡ bài nổi bật cũ nhất trong phạm vi tương ứng; hiển thị ở khu vực đặc biệt; ghi audit.
- **Gỡ:** Đặt `is_featured = false`; loại bỏ khoản thưởng 100 điểm tương ứng trong phép tính live; gỡ khỏi khu vực đặc biệt nhưng giữ bài trong feed/chuyên mục.
- **Ngoại lệ:** Bài vừa chuyển về nháp, bị khóa hoặc bị xóa; từ chối thao tác và refresh.
- **Hậu điều kiện:** Danh sách nổi bật không vượt giới hạn và chỉ chứa bài đủ điều kiện.

## Nhóm UC-J — Quản trị hệ thống và tài khoản

### UC026 — Cấu hình hệ thống

- **Tác nhân:** Admin.
- **Kích hoạt:** Mở tab “Cấu hình hệ thống” trên Dashboard mobile.
- **Tiền điều kiện:** Admin đã đăng nhập.
- **Luồng chính:** Tải giá trị hiện tại; Admin sửa các giới hạn như dung lượng/loại media, số media, ngưỡng vote để tính uy tín, ngưỡng trọng số report (mặc định 50), số bài nổi bật, mốc thông báo hoặc thông tin bảo trì; server validate kiểu/range; lưu, áp dụng cho domain liên quan và ghi audit.
- **Ngoại lệ:** Sai kiểu, ngoài khoảng cho phép hoặc xung đột phiên bản cấu hình thì không lưu.
- **Hậu điều kiện:** Cấu hình mới áp dụng cho hành động tương lai; file cũ vượt giới hạn mới vẫn được giữ, không hồi tố.

### UC027 — Phân quyền tài khoản

- **Tác nhân:** Admin.
- **Kích hoạt:** Chọn “Phân quyền/Thay đổi vai trò” trên tài khoản từ Dashboard mobile.
- **Tiền điều kiện:** Admin đã đăng nhập và có quyền cao hơn mục tiêu theo chính sách.
- **Nâng quyền:** Chọn role/scope mới; server kiểm tra ARS; cập nhật quyền và tăng `permissionVersion`; thu hồi mọi session/token family hiện hành của mục tiêu; ghi audit; thông báo thành công.
- **Gỡ quyền:** Chuyển QTV về User; thu hồi quyền Dashboard và token hiện hành.
- **Ngoại lệ:** Không được tự thay đổi quyền của mình hoặc thay đổi Admin ngang/cao hơn; server chặn dù client có hiển thị nút.
- **Hậu điều kiện:** Role mới chỉ có hiệu lực qua phiên/token mới và mọi truy cập được server kiểm tra lại.

### UC028 — Xem danh sách tài khoản

- **Tác nhân:** Admin.
- **Kích hoạt:** Mở Quản lý tài khoản trên Dashboard mobile.
- **Tiền điều kiện:** Admin đã đăng nhập.
- **Luồng chính:** Truy vấn tài khoản, mặc định sắp xếp mới đăng ký trước; hiển thị danh sách mobile có phân trang với tên, email, level/huy hiệu, role và trạng thái. Dashboard có thể hiển thị tổng người dùng và tỷ lệ tài khoản theo level/huy hiệu.
- **Tìm kiếm/lọc:** Tìm theo email/tên và lọc theo role/trạng thái; server áp dụng điều kiện và trả dữ liệu phân trang.
- **Ngoại lệ:** Lỗi server/database hiển thị thông báo có thể thử lại, không trình bày chi tiết hạ tầng nhạy cảm cho người dùng.
- **Hậu điều kiện:** Admin có thể chọn tài khoản để xem chi tiết, phân quyền hoặc thực hiện tác vụ quản trị đã được đặc tả.

---

## Quy tắc cập nhật tài liệu về sau

Khi nghiệp vụ thay đổi, cập nhật đồng thời:

1. Quy tắc dùng chung ở Phần 1 nếu thay đổi ảnh hưởng nhiều module.
2. Use case tương ứng ở Phần 2.
3. Mục `BIZ-*` liên quan: thay baseline bằng quyết định sản phẩm chính thức khi đã được cung cấp.
4. Các con số cấu hình/acceptance criteria nếu đã có giá trị chính thức.
5. Ngày biên soạn hoặc changelog nếu nhóm bắt đầu quản lý phiên bản tài liệu.

Không để quyết định nghiệp vụ chỉ tồn tại trong code, issue hoặc trao đổi chat mà không phản ánh lại vào tài liệu này.
