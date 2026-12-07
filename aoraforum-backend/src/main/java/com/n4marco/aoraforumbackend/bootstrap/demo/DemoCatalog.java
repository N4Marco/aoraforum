package com.n4marco.aoraforumbackend.bootstrap.demo;

import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostTextSpan;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Dữ liệu có mã cố định để đối chiếu với kịch bản thuyết trình. */
public final class DemoCatalog {
    private DemoCatalog() {}

    public static UUID id(String key) {
        return UUID.nameUUIDFromBytes(("aoraforum/demo/v1/" + key).getBytes(StandardCharsets.UTF_8));
    }

    public record Account(String key, String name, String bio, String scope, String category, String status) {}
    public record Category(String key, String name, String parent, String status) {}
    public record Group(String key, String name, String status) {}
    public record Tag(String key, String name, String group, String status) {}
    public record Revision(String title, String category, List<String> tags, String status,
                           String reviewer, String reason, String content, boolean spoiler) {}
    public record Post(int number, String author, Revision published, Revision pending, int history) {
        public String code() { return "DEMO-%02d".formatted(number); }
        public UUID id() { return DemoCatalog.id("post/" + number); }
    }

    public static List<Account> accounts() {
        return List.of(
                new Account("minh", "Minh Nguyễn", "Chia sẻ kinh nghiệm chơi game và xây dựng ứng dụng Spring Boot.", null, null, "ACTIVE"),
                new Account("an", "An Trần", "Thích thử nghiệm ứng dụng mobile và chia sẻ các mẹo nhỏ.", null, null, "ACTIVE"),
                new Account("linh", "Linh Phạm", "Ghi lại hành trình học React Native và khám phá thế giới game.", null, null, "ACTIVE"),
                new Account("moi", "Thành viên mới", null, null, null, "ACTIVE"),
                new Account("cap-quyen", "Tài khoản để cấp quyền", "Dùng để trình bày cấp QTV rồi chuyển về thành viên.", null, null, "ACTIVE"),
                new Account("qtv-game", "QTV Cộng đồng Game", "Phụ trách Game và các chuyên mục con Genshin, ZZZ.", "CATEGORY", "game", "ACTIVE"),
                new Account("qtv-tech", "QTV Công nghệ", "Phụ trách Công nghệ và các chuyên mục con Backend, Mobile.", "CATEGORY", "tech", "ACTIVE"),
                new Account("qtv-all", "QTV toàn diễn đàn", "Kiểm duyệt tất cả chuyên mục, vẫn không tự duyệt bài mình.", "GLOBAL", null, "ACTIVE"),
                new Account("het-han", "QTV đã hết hạn", "Quyền QTV hết hạn nên hiện là thành viên.", "EXPIRED", "game", "ACTIVE"),
                new Account("thu-hoi", "QTV đã bị thu hồi quyền", "Assignment cũ đã bị thu hồi; có thể cấp quyền mới để demo.", "REVOKED", "tech", "ACTIVE"),
                new Account("bi-khoa", "Tài khoản bị khóa", "Dùng cho bộ lọc trạng thái tài khoản và lỗi đăng nhập bị khóa.", null, null, "BANNED")
        );
    }

    public static List<Category> categories() {
        return List.of(
                new Category("game", "[Demo] Cộng đồng Game", null, "ACTIVE"),
                new Category("genshin", "[Demo] Genshin Impact", "game", "ACTIVE"),
                new Category("zzz", "[Demo] Zenless Zone Zero", "game", "ACTIVE"),
                new Category("tech", "[Demo] Công nghệ", null, "ACTIVE"),
                new Category("backend", "[Demo] Spring Boot", "tech", "ACTIVE"),
                new Category("mobile", "[Demo] React Native", "tech", "ACTIVE"),
                new Category("archive", "[Demo] Chuyên mục đã lưu trữ", null, "ARCHIVED"),
                new Category("archive-child", "[Demo] Con active của cha archive", "archive", "ACTIVE"),
                new Category("unused", "[Demo] Chuyên mục trống để xóa", null, "ACTIVE"),
                new Category("reorder", "[Demo] Chuyên mục để đổi thứ tự", null, "ACTIVE")
        );
    }

    public static List<Group> groups() {
        return List.of(new Group("type", "[Demo] Loại nội dung", "ACTIVE"),
                new Group("level", "[Demo] Cấp độ", "ACTIVE"),
                new Group("archived", "[Demo] Nhóm thẻ đã lưu trữ", "ARCHIVED"),
                new Group("empty", "[Demo] Nhóm trống để xóa", "ACTIVE"));
    }

    public static List<Tag> tags() {
        return List.of(new Tag("guide", "Demo Hướng dẫn", "type", "ACTIVE"),
                new Tag("news", "Demo Tin tức", "type", "ACTIVE"),
                new Tag("backend", "Demo Backend", "type", "ACTIVE"),
                new Tag("mobile", "Demo Mobile", "type", "ACTIVE"),
                new Tag("beginner", "Demo Người mới", "level", "ACTIVE"),
                new Tag("archived", "Demo Thẻ đã lưu trữ", "type", "ARCHIVED"),
                new Tag("archived-group", "Demo Thẻ active trong nhóm archive", "archived", "ACTIVE"),
                new Tag("unused", "Demo Thẻ trống để xóa", "level", "ACTIVE"));
    }

    public static List<Post> posts() {
        var posts = new ArrayList<Post>();
        posts.add(pending(1, "minh", "genshin", "Nháp hướng dẫn xây dựng đội hình", "DRAFT", null));
        posts.add(pending(2, "minh", "genshin", "Bài mới chờ QTV nhận duyệt", "REVIEWING", null));
        posts.add(pending(3, "an", "genshin", "Bài đã được QTV Game nhận", "REVIEWING", "qtv-game"));
        posts.add(pending(4, "linh", "genshin", "Bị từ chối vì thiếu nguồn tham khảo", "REJECTED", "qtv-game"));
        posts.add(published(5, "minh", "genshin", "Hướng dẫn đội hình kèm ảnh", "image"));
        posts.add(new Post(6, "linh", revision("Thông tin cốt truyện có spoiler", "zzz", "PUBLISHED", "qtv-game", "image", true), null, 0));
        posts.add(new Post(7, "minh", revision("Hướng dẫn Spring Boot đã cập nhật lần 3", "backend", "PUBLISHED", "qtv-tech", "rich", false), null, 2));
        posts.add(changed(8, "minh", "genshin", "Đã đăng và đang soạn bản sửa", "DRAFT", null, "genshin"));
        posts.add(changed(9, "minh", "genshin", "Bản sửa đang chờ, bản cũ vẫn công khai", "REVIEWING", null, "genshin"));
        posts.add(changed(10, "minh", "genshin", "Bản sửa đã được QTV nhận duyệt", "REVIEWING", "qtv-game", "genshin"));
        posts.add(changed(11, "minh", "genshin", "Bản sửa bị từ chối, giữ bản công khai", "REJECTED", "qtv-game", "genshin"));
        posts.add(pending(12, "qtv-game", "genshin", "Bài của QTV Game: không tự duyệt", "REVIEWING", null));
        posts.add(pending(13, "admin", "mobile", "Bài của Admin đang chờ duyệt", "REVIEWING", null));
        posts.add(pending(14, "an", "backend", "Thuộc scope Công nghệ, ngoài scope Game", "REVIEWING", "qtv-tech"));
        posts.add(changed(15, "minh", "genshin", "Sửa bài chuyển từ Game sang Công nghệ", "REVIEWING", null, "backend"));
        posts.add(pending(16, "linh", "genshin", "QTV toàn cục đã claim: Admin có thể nhận lại", "REVIEWING", "qtv-all"));
        posts.add(published(17, "minh", "archive", "Bài cũ trong chuyên mục đã archive", "text"));
        posts.add(withTag(published(18, "minh", "genshin", "Bài cũ dùng thẻ đã archive", "text"), "archived"));
        posts.add(withTag(published(19, "minh", "genshin", "Bài cũ dùng thẻ thuộc nhóm archive", "text"), "archived-group"));
        posts.add(published(20, "minh", "archive-child", "Con active nhưng cha đã archive", "text"));
        posts.add(published(21, "minh", "backend", "Bài dài minh họa đầy đủ định dạng editor", "rich"));
        posts.add(published(22, "minh", "mobile", "Video MP4 tải lên R2 và phát trong bài", "video"));
        posts.add(published(23, "minh", "mobile", "Liên kết ngoài và video YouTube", "youtube"));
        posts.add(pending(24, "minh", "archive", "Nháp bị chặn gửi vì chuyên mục archive", "DRAFT", null));
        posts.add(withTag(pending(25, "minh", "genshin", "Nháp bị chặn vì thẻ archive", "DRAFT", null), "archived"));
        posts.add(withTag(pending(26, "minh", "genshin", "Nháp bị chặn vì nhóm thẻ archive", "DRAFT", null), "archived-group"));
        posts.add(pending(27, "qtv-tech", "mobile", "Bài QTV bị từ chối và có thể sửa gửi lại", "REJECTED", "qtv-all"));
        posts.add(pending(28, "admin", "backend", "Nháp của Admin để demo chỉnh sửa", "DRAFT", null));
        posts.add(pending(29, "admin", "genshin", "Bài Admin đã được QTV Game nhận", "REVIEWING", "qtv-game"));
        posts.add(pending(30, "minh", "genshin", "Mẹo quản lý nguyên liệu cho người mới", "REVIEWING", null));
        posts.add(pending(31, "an", "backend", "Phân biệt transaction và flush trong JPA", "REVIEWING", null));
        posts.add(pending(32, "minh", "zzz", "Kinh nghiệm sắp xếp đội hình ZZZ", "REVIEWING", null));
        posts.add(pending(33, "minh", "backend", "Kiểm tra dữ liệu đầu vào với Bean Validation", "REVIEWING", null));
        posts.add(pending(34, "an", "mobile", "Cách giữ dữ liệu form khi API thất bại", "REVIEWING", null));
        posts.add(published(35, "minh", "genshin", "Lịch trình khám phá cho người mới", "text"));
        posts.add(published(36, "minh", "backend", "Tách controller, service và repository", "rich"));
        posts.add(published(37, "linh", "zzz", "Ảnh tham khảo và ghi chú về đội hình", "image"));
        posts.add(published(38, "an", "backend", "Nguồn tài liệu chính thức để tra cứu", "link"));
        posts.add(published(39, "minh", "mobile", "Tối ưu danh sách bài viết trên Android", "text"));
        posts.add(published(40, "minh", "genshin", "Cách chia sẻ kinh nghiệm với cộng đồng", "text"));
        posts.add(published(41, "minh", "genshin", "Ghi chú cập nhật sau một tuần trải nghiệm", "text"));
        posts.add(published(42, "minh", "backend", "Checklist trước khi gửi bài hướng dẫn", "text"));
        return List.copyOf(posts);
    }

    private static Post pending(int number, String author, String category, String title, String status, String reviewer) {
        return new Post(number, author, null, revision(title, category, status, reviewer, "text", false), 0);
    }
    private static Post published(int number, String author, String category, String title, String content) {
        String reviewer = category.startsWith("archive") ? "qtv-all"
                : List.of("game", "genshin", "zzz").contains(category) ? "qtv-game" : "qtv-tech";
        return new Post(number, author, revision(title, category, "PUBLISHED", reviewer, content, false), null, 0);
    }
    private static Post changed(int number, String author, String category, String title, String status, String reviewer, String nextCategory) {
        return new Post(number, author, revision(title + " — bản đang công khai", category, "PUBLISHED", "qtv-game", "text", false),
                revision(title + " — bản sửa mới", nextCategory, status, reviewer, "rich", false), 0);
    }
    private static Revision revision(String title, String category, String status, String reviewer, String content, boolean spoiler) {
        String tag = List.of("backend", "mobile").contains(category) ? category : "guide";
        return new Revision(title, category, List.of(tag, "beginner"), status, reviewer,
                status.equals("REJECTED") ? "Bổ sung nguồn tham khảo, giải thích rõ các bước và kiểm tra nội dung trước khi gửi lại." : null,
                content, spoiler);
    }
    private static Post withTag(Post post, String tag) {
        return new Post(post.number(), post.author(), tags(post.published(), tag), tags(post.pending(), tag), post.history());
    }
    private static Revision tags(Revision revision, String tag) {
        return revision == null ? null : new Revision(revision.title(), revision.category(), List.of(tag), revision.status(),
                revision.reviewer(), revision.reason(), revision.content(), revision.spoiler());
    }

    public static PostBody body(Post post, Revision revision, String variant) {
        var blocks = new ArrayList<PostBlock>();
        blocks.add(block("intro", "text", "Nội dung " + variant + " của " + post.code() + ". " + revision.title(), null, null, null, null, null));
        switch (revision.content()) {
            case "image", "video" -> blocks.add(block("media", revision.content(), "Media mẫu dùng để trình bày hiển thị và xem toàn màn hình.",
                    null, id("media/" + post.author() + "/" + revision.content()), "center", null, 100));
            case "youtube" -> blocks.add(block("youtube", "youtube", "Video giới thiệu khả năng chia sẻ nội dung của cộng đồng.",
                    "https://www.youtube.com/watch?v=aqz-KE-bpKQ", null, "center", null, 100));
            default -> { }
        }
        if (revision.content().equals("rich")) {
            blocks.add(block("heading", "heading", "Các bước chia sẻ một bài hướng dẫn rõ ràng", null, null, "left", 2, null));
            blocks.add(new PostBlock("formatted", "text", "Chữ đậm, nghiêng, gạch chân, gạch ngang, màu và liên kết.", false, false,
                    null, null, List.of(
                    new PostTextSpan("Chữ đậm, ", true, false, false, false, null, 20, null),
                    new PostTextSpan("nghiêng, ", false, true, false, false, null, null, null),
                    new PostTextSpan("gạch chân, ", false, false, true, false, null, null, null),
                    new PostTextSpan("gạch ngang, ", false, false, false, true, null, null, null),
                    new PostTextSpan("màu và ", false, false, false, false, "#FF9C01", null, null),
                    new PostTextSpan("liên kết.", false, false, false, false, null, null, "https://spring.io/guides")), "left", null, null));
            blocks.add(block("quote", "quote", "Một bài hướng dẫn tốt giúp người đọc có thể tự làm lại từng bước.", null, null, null, null, null));
            blocks.add(block("bullet-1", "bullet", "Chuẩn bị nội dung và nguồn tham khảo.", null, null, null, null, null));
            blocks.add(block("bullet-2", "bullet", "Kiểm tra ảnh, liên kết và chuyên mục.", null, null, null, null, null));
            blocks.add(block("ordered-1", "ordered", "Lưu nháp để kiểm tra bố cục.", null, null, null, null, null));
            blocks.add(block("ordered-2", "ordered", "Gửi bài và theo dõi phản hồi của QTV.", null, null, null, null, null));
            blocks.add(block("divider", "divider", "", null, null, null, null, null));
            blocks.add(block("center", "text", "Nội dung căn giữa", null, null, "center", null, null));
            blocks.add(block("right", "text", "Ghi chú căn phải", null, null, "right", null, null));
        }
        blocks.add(block("link", "link", "Tài liệu tham khảo chính thức", "https://spring.io/guides", null, null, null, null));
        blocks.add(block("closing", "text", "Bạn có thể dùng bài này để demo tìm kiếm, lọc theo chuyên mục/thẻ, mở hồ sơ tác giả và chia sẻ bài đã đăng.", null, null, null, null, null));
        return new PostBody(List.copyOf(blocks));
    }

    private static PostBlock block(String id, String type, String text, String url, UUID media, String align, Integer level, Integer width) {
        return new PostBlock(id, type, text, false, false, url, media, null, align, level, width);
    }
}
