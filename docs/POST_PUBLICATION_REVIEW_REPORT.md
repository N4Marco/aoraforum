# Bản đồ luồng đăng và duyệt bài BTL

Mở Markdown Preview rồi bấm **▶** để nhảy tới chức năng. [Chạy demo](../README.md) · [Cấu trúc 12 bảng](DATABASE_SCHEMA_DESIGN.md)

## Luồng trình bày

```mermaid
flowchart LR
    D["Nháp trên server"] --> R["Gửi REVIEWING"]
    R --> C["QTV hoặc Admin claim"]
    C -->|Nhả| R
    C -->|Từ chối kèm lý do| X["REJECTED"]
    C -->|Chấp nhận| P["PUBLISHED"]
    P -->|Tác giả sửa| N["Nháp mới, giữ bản cũ public"]
    N --> R
```

Controller gọi service để kiểm chủ bài, quyền, trạng thái và version. Khi chấp nhận, service cập nhật revision và ref công khai trong cùng giao dịch. Lịch sử liệt kê các bản từng công khai trước đó.

| Thao tác | Endpoint | Mở code |
| --- | --- | --- |
| Lưu nháp hoặc gửi duyệt | PUT /posts/{id}/draft, POST /posts/{id}/submit | [▶ PostService.write](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L34) |
| Xem hàng chờ | GET /posts/review-queue | [▶ PostQueryService.queue](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L134) |
| Nhận và nhả | POST /posts/{id}/claim, POST /posts/{id}/release-claim | [▶ PostService.claim](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L64) |
| Chấp nhận hoặc từ chối | POST /posts/{id}/review | [▶ PostService.review](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostService.java#L83) · [▶ Post.publish](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/entity/Post.java#L56) |
| Xem bài và lịch sử | GET /posts/{id}, GET /posts/{id}/revisions | [▶ PostQueryService.get](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L56) · [▶ history](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L90) |
| Xem dữ liệu claim riêng | DTO chi tiết và hàng chờ | [▶ PostQueryService.reviewInfo](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostQueryService.java#L159) |
| Upload ảnh/video | POST /posts/media | [▶ PostMediaService.upload](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/service/PostMediaService.java#L44) · [▶ PostBlock.mediaId](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/dto/PostBlock.java#L28) |

Các route dùng tiền tố `/api/v1`. [▶ PostController](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/content/controller/PostController.java#L38)

## Màn hình

| Màn hình | Mở code |
| --- | --- |
| Editor cho bài mới, nháp và bản sửa | [▶ PostEditorScreen](../aoraforum-frontend/src/features/content/screens/PostEditorScreen.tsx) |
| Tab duyệt và trang xử lý | [▶ Hàng chờ](../aoraforum-frontend/src/app/(tabs)/moderate.tsx) · [▶ PostReviewScreen](../aoraforum-frontend/src/features/content/screens/PostReviewScreen.tsx) |
| Bài công khai và thông tin riêng của tác giả | [▶ PostDetailScreen](../aoraforum-frontend/src/features/content/screens/PostDetailScreen.tsx) |
| Đọc nguyên bài cũ | [▶ PostHistoryScreen](../aoraforum-frontend/src/features/content/screens/PostHistoryScreen.tsx) |
| Chuyên mục, thẻ và nhóm thẻ | [▶ TaxonomyScreen](../aoraforum-frontend/src/features/taxonomy/screens/TaxonomyScreen.tsx) |
| Gán quyền QTV | [▶ AdminAccountScreen](../aoraforum-frontend/src/features/administration/screens/AdminAccountScreen.tsx) · [▶ AccountAdministrationService.changeRoles](../aoraforum-backend/src/main/java/com/n4marco/aoraforumbackend/modules/administration/service/AccountAdministrationService.java#L66) |

## Phân quyền

QTV xem các chuyên mục trong phạm vi được cấp và duyệt bài của người khác. Với bản sửa chuyển chuyên mục, hệ thống kiểm quyền ở cả bản public và bản mới. Admin có thể nhận lại bài đang claim và tự xử lý bài mình. Mọi quyết định đều yêu cầu chủ claim hiện tại.

Thông tin xử lý chỉ xuất hiện trong dữ liệu riêng của tác giả, QTV đúng scope và Admin. DTO của phiên bản dùng cho bài công khai và lịch sử chỉ có nội dung.

## Lệch đặc tả

Các khác biệt về level, nháp local, Diff View, audit, thông báo và upload nằm tại [mục cuối của thiết kế BTL](DATABASE_SCHEMA_DESIGN.md#8-lệch-đặc-tả).
