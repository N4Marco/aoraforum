# Media của bộ demo

- `guide.webp`: sao chép ảnh từ bài viết cũ mà chủ repository đã cung cấp/import từ database bản full; không thay nội dung ảnh.
- `avatar.png`: tái sử dụng icon của ứng dụng tại `aoraforum-frontend/assets/images/icon.png`.
- `flower.mp4`: video mẫu từ [MDN shared assets](https://mdn.github.io/shared-assets/videos/flower.mp4), dùng trong [ví dụ phần tử video của MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video). Tham khảo [nguồn và giấy phép MDN shared assets](https://github.com/mdn/shared-assets).

Seeder upload các file này vào prefix `btl/demo/v1/` trên R2 đang được cấu hình. Không dùng URL giả hoặc gắn media của tài khoản khác vào bài mới. Các object có key cố định; khi một lượt seed DB thất bại, lần thử lại dùng lại các key demo đó. Không xóa media cũ của ứng dụng.
