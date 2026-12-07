package com.n4marco.aoraforumbackend.bootstrap.demo;

import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.auth.service.PasswordPolicy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.n4marco.aoraforumbackend.bootstrap.demo.DemoCatalog.id;

/** Chỉ thêm bộ dữ liệu độc lập; không UPSERT hay reset dữ liệu đã dùng để trình bày. */
@Service
@RequiredArgsConstructor
@Slf4j
public class DemoSeedService {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final R2StorageService storage;
    private final ObjectMapper json;

    @Transactional(rollbackFor = Exception.class)
    public boolean seed(String adminEmail, String password) throws IOException {
        jdbc.execute("SELECT pg_advisory_xact_lock(1739100241)");
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM posts WHERE id = ?)", Boolean.class, id("post/1")))) {
            log.info("Bộ demo v1 đã tồn tại; giữ nguyên dữ liệu và các thao tác trình bày.");
            return false;
        }
        if (jdbc.queryForObject("SELECT to_regclass('user_profiles') IS NOT NULL", Boolean.class) != Boolean.TRUE) {
            throw new IllegalStateException("Cần áp dụng migration V2 trước khi seed demo.");
        }
        new PasswordPolicy().validate(password);
        UUID admin = jdbc.queryForObject("SELECT id FROM users WHERE lower(email) = lower(?) AND status = 'ACTIVE'",
                UUID.class, adminEmail);
        if (admin == null || !Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM role_assignments a JOIN roles r ON r.id = a.role_id
                  WHERE a.user_id = ? AND r.code = 'ADMIN' AND a.revoked_at IS NULL
                    AND a.valid_from <= now() AND (a.valid_until IS NULL OR a.valid_until > now()))
                """, Boolean.class, admin))) {
            throw new IllegalStateException("Không tìm thấy Admin đang hoạt động theo SEED_ADMIN_EMAIL.");
        }
        assertNamesAvailable();
        Instant now = Instant.now();
        Map<String, UUID> actors = new HashMap<>();
        actors.put("admin", admin);
        seedAccounts(actors, password, now);
        seedTaxonomy();
        seedAssignments(actors, admin, now);
        seedMedia(actors, now);
        for (DemoCatalog.Post post : DemoCatalog.posts()) seedPost(post, actors, now);
        // Ép kiểm FK/unique deferred trước khi báo thành công.
        jdbc.execute("SET CONSTRAINTS ALL IMMEDIATE");
        log.info("Đã thêm demo v1: {} tài khoản, {} chuyên mục, {} nhóm thẻ, {} thẻ, {} bài. Không thay dữ liệu cũ.",
                DemoCatalog.accounts().size(), DemoCatalog.categories().size(), DemoCatalog.groups().size(),
                DemoCatalog.tags().size(), DemoCatalog.posts().size());
        return true;
    }

    private void assertNamesAvailable() {
        for (DemoCatalog.Account account : DemoCatalog.accounts()) {
            if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ? OR lower(username) = ?)",
                    Boolean.class, email(account.key()), "demo-" + account.key()))) {
                throw new IllegalStateException("Tên/email demo-" + account.key() + " đã có. Dừng seed để giữ dữ liệu hiện tại.");
            }
        }
        for (DemoCatalog.Category category : DemoCatalog.categories()) {
            if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM categories WHERE lower(name) = lower(?) OR slug = ?)",
                    Boolean.class, category.name(), "demo-" + category.key()))) {
                throw new IllegalStateException("Chuyên mục demo đã có nhưng bộ seed chưa hoàn chỉnh; không ghi đè.");
            }
        }
        for (DemoCatalog.Group group : DemoCatalog.groups()) {
            if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM tag_groups WHERE lower(name) = lower(?))", Boolean.class, group.name()))) {
                throw new IllegalStateException("Nhóm thẻ demo đã tồn tại; không ghi đè.");
            }
        }
        for (DemoCatalog.Tag tag : DemoCatalog.tags()) {
            if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM tags WHERE lower(name) = lower(?) OR slug = ?)",
                    Boolean.class, tag.name(), "demo-" + tag.key()))) {
                throw new IllegalStateException("Thẻ demo đã tồn tại; không ghi đè.");
            }
        }
    }

    private void seedAccounts(Map<String, UUID> actors, String password, Instant now) {
        int index = 0;
        for (DemoCatalog.Account account : DemoCatalog.accounts()) {
            UUID user = id("account/" + account.key());
            actors.put(account.key(), user);
            Timestamp registered = at(now.minus(Duration.ofDays(100 - index++)));
            jdbc.update("INSERT INTO users (id, email, username, status, email_verified_at, registered_at) VALUES (?, ?, ?, ?, ?, ?)",
                    user, email(account.key()), "demo-" + account.key(), account.status(), registered, registered);
            jdbc.update("""
                    INSERT INTO auth_identities (id, user_id, provider, provider_subject, password_hash, verified_at, linked_at)
                    VALUES (?, ?, 'LOCAL', ?, ?, ?, ?)
                    """, id("identity/" + account.key()), user, email(account.key()), encoder.encode(password), registered, registered);
            jdbc.update("""
                    INSERT INTO user_profiles (user_id, display_name, bio, date_of_birth, gender)
                    VALUES (?, ?, ?, ?, ?)
                    """, user, account.name(), account.bio(), account.key().equals("moi") ? null : LocalDate.of(2000, 5, 15), "UNDISCLOSED");
        }
    }

    private void seedTaxonomy() {
        int rootOrder = jdbc.queryForObject("SELECT coalesce(max(sort_order), -1) + 1 FROM categories WHERE parent_id IS NULL", Integer.class);
        Map<String, Integer> childOrders = new HashMap<>();
        for (DemoCatalog.Category category : DemoCatalog.categories()) {
            int order = category.parent() == null ? rootOrder++ : childOrders.merge(category.parent(), 1, Integer::sum) - 1;
            jdbc.update("INSERT INTO categories (id, parent_id, name, slug, description, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    id("category/" + category.key()), category.parent() == null ? null : id("category/" + category.parent()),
                    category.name(), "demo-" + category.key(), "Chuyên mục thuộc bộ dữ liệu thuyết trình Aora Forum.", category.status(), order);
        }
        int groupOrder = jdbc.queryForObject("SELECT coalesce(max(sort_order), -1) + 1 FROM tag_groups", Integer.class);
        for (DemoCatalog.Group group : DemoCatalog.groups()) {
            jdbc.update("INSERT INTO tag_groups (id, name, status, sort_order) VALUES (?, ?, ?, ?)",
                    id("group/" + group.key()), group.name(), group.status(), groupOrder++);
        }
        for (DemoCatalog.Tag tag : DemoCatalog.tags()) {
            jdbc.update("INSERT INTO tags (id, group_id, name, slug, status) VALUES (?, ?, ?, ?, ?)", id("tag/" + tag.key()),
                    id("group/" + tag.group()), tag.name(), "demo-" + tag.key(), tag.status());
        }
    }

    private void seedAssignments(Map<String, UUID> actors, UUID admin, Instant now) {
        UUID role = jdbc.queryForObject("SELECT id FROM roles WHERE code = 'MODERATOR'", UUID.class);
        for (DemoCatalog.Account account : DemoCatalog.accounts()) {
            if (account.scope() == null) continue;
            boolean expired = account.scope().equals("EXPIRED");
            boolean revoked = account.scope().equals("REVOKED");
            boolean global = account.scope().equals("GLOBAL");
            jdbc.update("""
                    INSERT INTO role_assignments (id, user_id, role_id, assigned_by, scope_type, scope_category_id,
                      valid_from, valid_until, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, id("assignment/" + account.key()), actors.get(account.key()), role, admin,
                    global ? "GLOBAL" : "CATEGORY", global ? null : id("category/" + account.category()),
                    at(now.minus(Duration.ofDays(30))), expired ? at(now.minus(Duration.ofDays(1)))
                            : at(now.plus(Duration.ofDays(365))), revoked ? at(now.minus(Duration.ofDays(2))) : null);
        }
    }

    private void seedMedia(Map<String, UUID> actors, Instant now) throws IOException {
        for (String owner : List.of("minh", "linh")) addMedia(owner, "image", "demo/guide.webp", "image/webp", actors, now);
        addMedia("minh", "video", "demo/flower.mp4", "video/mp4", actors, now);
        for (String owner : List.of("minh", "qtv-game", "qtv-tech")) {
            UUID media = addMedia(owner, "avatar", "demo/avatar.png", "image/png", actors, now);
            jdbc.update("UPDATE user_profiles SET avatar_media_id = ? WHERE user_id = ?", media, actors.get(owner));
        }
    }

    private UUID addMedia(String owner, String type, String file, String mime, Map<String, UUID> actors, Instant now) throws IOException {
        var resource = new ClassPathResource(file);
        byte[] bytes;
        try (var input = resource.getInputStream()) { bytes = input.readAllBytes(); }
        UUID media = id("media/" + owner + "/" + type);
        String key = "btl/demo/v1/" + media + "/" + resource.getFilename();
        storage.upload(key, mime, new java.io.ByteArrayInputStream(bytes), bytes.length);
        jdbc.update("INSERT INTO media_assets (id, owner_id, object_key, mime_type, size_bytes, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)",
                media, actors.get(owner), key, mime, bytes.length, at(now.minus(Duration.ofDays(45))));
        return media;
    }

    private void seedPost(DemoCatalog.Post post, Map<String, UUID> actors, Instant now) {
        Instant publishedAt = now.minus(Duration.ofHours(post.number()));
        Instant created = post.published() == null
                ? now.minus(Duration.ofHours(12)).plus(Duration.ofMinutes(post.number()))
                : publishedAt.minus(Duration.ofDays(post.history() + 1L));
        jdbc.update("INSERT INTO posts (id, author_id, created_at, updated_at, entity_version) VALUES (?, ?, ?, ?, ?)",
                post.id(), actors.get(post.author()), at(created), at(created), 1L);
        UUID published = null;
        for (int i = 0; i < post.history(); i++) {
            insertRevision(post, post.published(), "history-" + i, "bản công khai trước đây số " + (i + 1),
                    publishedAt.minus(Duration.ofDays(post.history() - i)), actors);
        }
        if (post.published() != null) published = insertRevision(post, post.published(), "published", "bản công khai hiện tại", publishedAt, actors);
        UUID pending = null;
        Instant updated = post.published() == null ? created : publishedAt;
        if (post.pending() != null) {
            updated = now.minus(Duration.ofHours(6)).plus(Duration.ofMinutes(post.number() * 3L));
            pending = insertRevision(post, post.pending(), "pending", "bản nháp hoặc bản gửi mới nhất", updated, actors);
        }
        jdbc.update("UPDATE posts SET published_revision_id = ?, pending_revision_id = ?, updated_at = ? WHERE id = ?",
                published, pending, at(updated), post.id());
    }

    private UUID insertRevision(DemoCatalog.Post post, DemoCatalog.Revision revision, String key, String variant,
                                Instant time, Map<String, UUID> actors) {
        UUID revisionId = id("revision/" + post.number() + "/" + key);
        boolean draft = revision.status().equals("DRAFT");
        boolean decided = List.of("PUBLISHED", "REJECTED").contains(revision.status());
        jdbc.update("""
                INSERT INTO post_revisions (id, post_id, category_id, title, body, tag_ids, spoiler, status,
                  created_at, submitted_at, reviewed_at, reviewer_id, rejection_reason)
                VALUES (?, ?, ?, ?, ?::jsonb, ?::jsonb, ?, ?, ?, ?, ?, ?, ?)
                """, revisionId, post.id(), id("category/" + revision.category()), "[" + post.code() + "] " + revision.title()
                        + (key.startsWith("history-") ? " — " + variant : ""), json.writeValueAsString(DemoCatalog.body(post, revision, variant)),
                json.writeValueAsString(revision.tags().stream().map(tag -> id("tag/" + tag)).toList()), revision.spoiler(), revision.status(),
                at(time.minusSeconds(1200)), draft ? null : at(time.minusSeconds(600)), decided ? at(time) : null,
                revision.reviewer() == null ? null : actors.get(revision.reviewer()), revision.reason());
        return revisionId;
    }

    public static String email(String key) { return "demo-" + key + "@example.com"; }
    private static Timestamp at(Instant time) { return Timestamp.from(time); }
}
