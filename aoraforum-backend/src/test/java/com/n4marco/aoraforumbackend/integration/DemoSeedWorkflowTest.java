package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.bootstrap.demo.DemoCatalog;
import com.n4marco.aoraforumbackend.bootstrap.demo.DemoSeedService;
import com.n4marco.aoraforumbackend.integration.mail.service.EmailSender;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.service.PostMediaService;
import com.n4marco.aoraforumbackend.modules.content.service.PostValidationService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.n4marco.aoraforumbackend.bootstrap.demo.DemoCatalog.id;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@Testcontainers
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
class DemoSeedWorkflowTest {
    private static final String PASSWORD = "change-me";
    private static final KeyPair KEYS = keys();
    @Container static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:16-alpine");
    @Container static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @Autowired WebApplicationContext context;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired DemoSeedService seed;
    @Autowired PasswordEncoder passwords;
    @Autowired PostValidationService validation;
    @Autowired PostMediaService media;
    @MockitoBean EmailSender email;
    @MockitoBean R2StorageService storage;
    private MockMvc mvc;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry values) {
        values.add("spring.datasource.url", DATABASE::getJdbcUrl);
        values.add("spring.datasource.username", DATABASE::getUsername);
        values.add("spring.datasource.password", DATABASE::getPassword);
        values.add("spring.data.redis.host", REDIS::getHost);
        values.add("spring.data.redis.port", REDIS::getFirstMappedPort);
        values.add("spring.data.redis.password", () -> "");
        values.add("app.jwt.private-key-base64", () -> Base64.getEncoder().encodeToString(KEYS.getPrivate().getEncoded()));
        values.add("app.jwt.public-key-base64", () -> Base64.getEncoder().encodeToString(KEYS.getPublic().getEncoded()));
        values.add("app.jwt.issuer", () -> "demo-test");
        values.add("app.jwt.audience", () -> "demo-test-client");
        values.add("app.auth.otp-pepper", () -> "demo-test-pepper");
        values.add("app.auth.max-login-failures", () -> 100);
        values.add("app.cors.allowed-origins[0]", () -> "http://localhost");
        values.add("app.email.provider", () -> "smtp");
        values.add("app.email.from", () -> "test@example.com");
        values.add("app.seed-admin.email", () -> "demo-admin@example.com");
        values.add("app.seed-admin.username", () -> "test-admin");
        values.add("app.seed-admin.password", () -> PASSWORD);
        values.add("app.demo-seed.enabled", () -> false);
        values.add("logging.level.root", () -> "WARN");
        values.add("logging.level.org.springframework.web", () -> "WARN");
    }

    @BeforeEach
    void setup() throws Exception {
        assertThat(seed.seed("demo-admin@example.com", PASSWORD)).isTrue();
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class)).build();
        when(storage.url(anyString())).thenAnswer(call -> "https://media.example.com/" + call.getArgument(0));
    }

    @Test
    @Transactional
    @DisplayName("Seed đầy đủ trạng thái, body hợp lệ, media thuộc tác giả và mật khẩu BCrypt")
    void seedsValidContentAndAccounts() throws Exception {
        assertThat(jdbc.queryForObject("SELECT count(*) FROM posts", Integer.class)).isEqualTo(42);
        assertThat(jdbc.queryForList("SELECT DISTINCT status FROM post_revisions", String.class))
                .containsExactlyInAnyOrder("DRAFT", "REVIEWING", "REJECTED", "PUBLISHED");
        for (DemoCatalog.Account account : DemoCatalog.accounts()) {
            String hash = jdbc.queryForObject("SELECT password_hash FROM auth_identities WHERE user_id = ?", String.class, id("account/" + account.key()));
            assertThat(hash).isNotEqualTo(PASSWORD);
            assertThat(passwords.matches(PASSWORD, hash)).isTrue();
        }
        for (DemoCatalog.Post post : DemoCatalog.posts()) {
            for (DemoCatalog.Revision revision : new DemoCatalog.Revision[]{post.published(), post.pending()}) {
                if (revision == null) continue;
                var body = DemoCatalog.body(post, revision, "kiểm tra");
                var request = new PostWriteRequest(1, revision.title(), body, id("category/" + revision.category()),
                        revision.tags().stream().map(tag -> id("tag/" + tag)).toList(), revision.spoiler());
                validation.validate(request, !revision.status().equals("DRAFT"));
                if (!post.author().equals("admin")) media.validate(body, id("account/" + post.author()));
            }
        }
        verifyNoInteractions(email);
    }

    @Test
    @Transactional
    @DisplayName("Feed, hàng chờ, danh sách cá nhân và quản trị đều có dữ liệu qua trang tiếp theo")
    void supportsPaginationSearchAndProfiles() throws Exception {
        JsonNode feed = request("GET", "/posts", null, null, 200);
        assertThat(feed.get("items").size()).isEqualTo(15);
        assertThat(feed.get("nextCursor").asText()).isEqualTo("1");
        assertThat(request("GET", "/posts?cursor=1", null, null, 200).get("items").size()).isEqualTo(8);
        assertThat(request("GET", "/posts?query=DEMO-21", null, null, 200).get("items").size()).isEqualTo(1);
        assertThat(request("GET", "/posts?tagIds=" + id("tag/archived"), null, null, 200).get("items").size()).isEqualTo(1);
        assertThat(request("GET", "/posts/review-queue", login("qtv-all"), null, 200).get("nextCursor").isNull()).isFalse();
        assertThat(request("GET", "/posts/mine", login("minh"), null, 200).get("nextCursor").isNull()).isFalse();
        assertThat(request("GET", "/admin/accounts", admin(), null, 200).get("hasMore").asBoolean()).isTrue();
        assertThat(request("GET", "/profiles/me", login("minh"), null, 200).get("avatarUrl").asText()).contains("btl/demo/v1/");
        JsonNode empty = request("GET", "/profiles/me", login("moi"), null, 200);
        assertThat(empty.get("bio").isNull()).isTrue();
        assertThat(empty.get("avatarUrl").isNull()).isTrue();
        assertThat(request("GET", "/posts/mine", login("moi"), null, 200).get("items").size()).isZero();
        JsonNode publicProfile = request("GET", "/profiles/public/" + id("account/minh"), null, null, 200);
        assertThat(publicProfile.has("email")).isFalse();
    }

    @Test
    @Transactional
    @DisplayName("QTV chỉ nhận bài trong scope, kế thừa chuyên mục con và không tự duyệt")
    void enforcesScopesAndOwnPostRestriction() throws Exception {
        String game = login("qtv-game");
        String tech = login("qtv-tech");
        String global = login("qtv-all");
        JsonNode article = detail(2, game);
        JsonNode claimed = request("POST", path(2) + "/claim", game, claim(article), 200);
        request("POST", path(2) + "/release-claim", game, claim(claimed), 200);
        request("GET", path(14), game, null, 404);
        JsonNode own = detail(12, game);
        assertThat(own.get("reviewClaim").get("canClaim").asBoolean()).isFalse();
        request("POST", path(12) + "/claim", game, claim(own), 403);
        JsonNode moved = detail(15, global);
        request("POST", path(15) + "/claim", game, claim(moved), 403);
        request("POST", path(15) + "/claim", tech, claim(moved), 403);
        request("POST", path(15) + "/claim", global, claim(moved), 200);
    }

    @Test
    @Transactional
    @DisplayName("Admin nhận lại claim và tự duyệt bài Admin, người giữ claim cũ bị chặn")
    void demonstratesClaimTakeoverAndAdminOwnPost() throws Exception {
        String admin = admin();
        String game = login("qtv-game");
        JsonNode taken = request("POST", path(3) + "/claim", admin, claim(detail(3, admin)), 200);
        request("POST", path(3) + "/review", game, decision(taken), 409);
        request("POST", path(3) + "/review", admin, decision(taken), 200);
        JsonNode own = request("POST", path(13) + "/claim", admin, claim(detail(13, admin)), 200);
        request("POST", path(13) + "/review", admin, decision(own), 200);
    }

    @Test
    @Transactional
    @DisplayName("Bản sửa chờ hoặc bị từ chối không thay nội dung công khai, lịch sử giữ bản cũ")
    void keepsPublicContentWhileReviewingEdits() throws Exception {
        String writer = login("minh");
        String game = login("qtv-game");
        JsonNode before = detail(9, null);
        assertThat(before.get("pendingRevision").isNull()).isTrue();
        assertThat(detail(9, writer).get("canEdit").asBoolean()).isFalse();
        JsonNode claimed = request("POST", path(9) + "/claim", game, claim(detail(9, game)), 200);
        JsonNode accepted = request("POST", path(9) + "/review", game, decision(claimed), 200);
        assertThat(accepted.get("publishedRevision").get("title").asText()).contains("bản sửa mới");
        assertThat(request("GET", path(9) + "/revisions", null, null, 200).get(0).get("id").asText())
                .isEqualTo(before.get("publishedRevision").get("id").asText());
        assertThat(request("GET", path(7) + "/revisions", null, null, 200).size()).isEqualTo(2);
        assertThat(detail(11, writer).get("reviewClaim").get("rejectionReason").asText()).isNotBlank();
        assertThat(detail(11, null).has("reviewClaim")).isFalse();
    }

    @Test
    @Transactional
    @DisplayName("Archive giữ bài cũ đọc được nhưng chặn bài mới, mục đang dùng không xóa được")
    void demonstratesArchivedAndUnusedTaxonomy() throws Exception {
        String admin = admin();
        String writer = login("minh");
        for (int number : List.of(17, 18, 19, 20)) detail(number, null);
        for (int number : List.of(24, 25, 26)) {
            JsonNode post = detail(number, writer);
            JsonNode revision = post.get("pendingRevision");
            request("POST", path(number) + "/submit", writer, Map.of("baseVersion", post.get("version").asLong(),
                    "title", revision.get("title").asText(), "body", revision.get("body"), "categoryId", revision.get("categoryId").asText(),
                    "tagIds", revision.get("tagIds"), "spoiler", false), 409);
        }
        request("DELETE", "/admin/categories/" + id("category/game"), admin, null, 409);
        request("DELETE", "/admin/tags/" + id("tag/guide"), admin, null, 409);
        request("DELETE", "/admin/tag-groups/" + id("group/type"), admin, null, 409);
        request("DELETE", "/admin/categories/" + id("category/unused"), admin, null, 204);
        request("DELETE", "/admin/tags/" + id("tag/unused"), admin, null, 204);
        request("DELETE", "/admin/tag-groups/" + id("group/empty"), admin, null, 204);
    }

    @Test
    @Transactional
    @DisplayName("Quyền hết hạn/thu hồi không còn hiệu lực, đổi quyền thu hồi phiên cũ")
    void demonstratesRoleChangesAndAccountStates() throws Exception {
        for (String key : List.of("het-han", "thu-hoi")) {
            JsonNode session = loginSession(key);
            assertThat(session.get("user").get("roles").toString()).doesNotContain("MODERATOR");
            request("GET", "/posts/review-queue", session.get("accessToken").asText(), null, 403);
        }
        request("POST", "/auth/login", null, Map.of("email", DemoSeedService.email("bi-khoa"), "password", PASSWORD), 403);
        String admin = admin();
        String old = login("cap-quyen");
        String path = "/admin/accounts/" + id("account/cap-quyen");
        JsonNode account = request("GET", path, admin, null, 200);
        request("PUT", path + "/roles", admin, Map.of("role", "MODERATOR", "scope", "CATEGORY",
                "categoryIds", List.of(id("category/game")), "permissionVersion", account.get("permissionVersion").asText(),
                "validUntil", Instant.now().plusSeconds(86400).toString()), 200);
        request("GET", "/posts/mine", old, null, 401);
        assertThat(loginSession("cap-quyen").get("user").get("roles").toString()).contains("MODERATOR");
    }

    @Test
    @Transactional
    @DisplayName("Chạy lại không nhân bản, không reset mật khẩu hay hoàn tác bài đã demo")
    void keepsPresentationChangesWhenRunAgain() throws Exception {
        UUID revision = id("revision/1/pending");
        jdbc.update("UPDATE post_revisions SET title = 'Đã sửa trong buổi thuyết trình' WHERE id = ?", revision);
        jdbc.update("DELETE FROM categories WHERE id = ?", id("category/unused"));
        String hash = jdbc.queryForObject("SELECT password_hash FROM auth_identities WHERE user_id = ?", String.class, id("account/minh"));
        clearInvocations(storage);
        assertThat(seed.seed("demo-admin@example.com", "another-password")).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM posts", Integer.class)).isEqualTo(42);
        assertThat(jdbc.queryForObject("SELECT title FROM post_revisions WHERE id = ?", String.class, revision)).isEqualTo("Đã sửa trong buổi thuyết trình");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM categories WHERE id = ?", Integer.class, id("category/unused"))).isZero();
        assertThat(jdbc.queryForObject("SELECT password_hash FROM auth_identities WHERE user_id = ?", String.class, id("account/minh"))).isEqualTo(hash);
        verifyNoInteractions(storage);
    }

    private JsonNode detail(int number, String token) throws Exception { return request("GET", path(number), token, null, 200); }
    private String path(int number) { return "/posts/" + id("post/" + number); }
    private Map<String, Object> claim(JsonNode post) {
        return Map.of("baseVersion", post.get("version").asLong(), "revisionId", post.get("pendingRevision").get("id").asText());
    }
    private Map<String, Object> decision(JsonNode post) {
        return Map.of("baseVersion", post.get("version").asLong(), "revisionId", post.get("pendingRevision").get("id").asText(), "approve", true, "reason", "");
    }
    private JsonNode loginSession(String key) throws Exception {
        return request("POST", "/auth/login", null, Map.of("email", DemoSeedService.email(key), "password", PASSWORD), 200);
    }
    private String login(String key) throws Exception { return loginSession(key).get("accessToken").asText(); }
    private String admin() throws Exception {
        return request("POST", "/auth/login", null, Map.of("email", "demo-admin@example.com", "password", PASSWORD), 200).get("accessToken").asText();
    }
    private JsonNode request(String method, String path, String token, Object body, int status) throws Exception {
        var request = MockMvcRequestBuilders.request(HttpMethod.valueOf(method), "/api/v1" + path);
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.contentType("application/json").content(json.writeValueAsString(body));
        var response = mvc.perform(request).andReturn().getResponse();
        assertThat(response.getStatus()).as(method + " " + path
                + (response.getStatus() >= 400 ? ": " + response.getContentAsString() : "")).isEqualTo(status);
        return status == 204 ? null : json.readTree(response.getContentAsString());
    }
    private static KeyPair keys() {
        try { var keys = KeyPairGenerator.getInstance("RSA"); keys.initialize(2048); return keys.generateKeyPair(); }
        catch (Exception failure) { throw new IllegalStateException(failure); }
    }
}
