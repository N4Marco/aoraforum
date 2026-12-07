package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import com.n4marco.aoraforumbackend.integration.mail.service.EmailSender;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;

@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BtlPostWorkflowTest {

    private static final String PASSWORD = "Demo!Pass123";
    private static final KeyPair KEYS = createKeys();

    @Container
    static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:16-alpine");

    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper json;

    @Autowired
    JdbcTemplate jdbc;

    @MockitoBean
    EmailSender email;

    @MockitoBean
    R2StorageService storage;

    private final HttpClient client = HttpClient.newHttpClient();

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry properties) {
        properties.add("spring.datasource.url", DATABASE::getJdbcUrl);
        properties.add("spring.datasource.username", DATABASE::getUsername);
        properties.add("spring.datasource.password", DATABASE::getPassword);
        properties.add("spring.data.redis.host", REDIS::getHost);
        properties.add("spring.data.redis.port", REDIS::getFirstMappedPort);
        properties.add("spring.data.redis.password", () -> "");
        properties.add("app.jwt.private-key-base64", () -> Base64.getEncoder().encodeToString(KEYS.getPrivate().getEncoded()));
        properties.add("app.jwt.public-key-base64", () -> Base64.getEncoder().encodeToString(KEYS.getPublic().getEncoded()));
        properties.add("app.auth.otp-pepper", () -> "btl-integration-otp-pepper");
        properties.add("app.seed-admin.email", () -> "admin@example.com");
        properties.add("app.seed-admin.username", () -> "demo-admin");
        properties.add("app.seed-admin.password", () -> PASSWORD);
    }

    @Test
    void keepsPublishedRevisionAndProtectsReviewAndHistory() throws Exception {
        assertThat(jdbc.queryForList("""
                SELECT table_name FROM information_schema.tables
                WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
                """, String.class)).containsExactlyInAnyOrder(
                "flyway_schema_history", "users", "auth_identities", "auth_challenges", "auth_sessions",
                "roles", "role_assignments", "categories", "tag_groups", "tags", "posts", "post_revisions", "media_assets", "user_profiles");

        AtomicReference<String> otp = new AtomicReference<>();
        doAnswer(call -> {
            EmailMessage message = call.getArgument(0);
            var digits = Pattern.compile("\\b[0-9]{6}\\b").matcher(message.textBody());
            assertThat(digits.find()).isTrue();
            otp.set(digits.group());
            return null;
        }).when(email).send(any(EmailMessage.class));
        when(storage.url(anyString())).thenAnswer(call -> "https://media.example.com/" + call.getArgument(0));

        String admin = accessToken(login("admin@example.com"));
        JsonNode author = register("writer@example.com", "writer-demo", otp);
        JsonNode moderator = register("moderator@example.com", "moderator-demo", otp);
        String writer = accessToken(author);

        String category = createCategory(admin, "Thảo luận", "thao-luan", 0);
        String otherCategory = createCategory(admin, "Ngoài phạm vi", "ngoai-pham-vi", 1);
        String group = request("POST", "/admin/tag-groups", admin, Map.of(
                "name", "Chủ đề", "status", "ACTIVE", "sortOrder", 0), 201).get("id").asText();
        String tag = request("POST", "/admin/tags", admin, Map.of(
                "name", "BTL", "slug", "btl", "status", "ACTIVE", "groupId", group), 201).get("id").asText();

        String moderatorId = moderator.get("user").get("id").asText();
        String accountPath = "/admin/accounts/" + moderatorId;
        JsonNode account = request("GET", accountPath, admin, null, 200);
        request("PUT", accountPath + "/roles", admin, Map.of("role", "MODERATOR", "scope", "CATEGORY",
                "categoryIds", List.of(category), "permissionVersion", account.get("permissionVersion").asText()), 200);
        String reviewer = accessToken(login("moderator@example.com"));
        request("GET", "/admin/accounts", admin, null, 200);

        String postPath = "/posts/" + UUID.randomUUID();
        String media = upload(writer, category).get("id").asText();
        JsonNode draft = request("PUT", postPath + "/draft", writer, content(0, "Bản đầu", category, tag, media), 200);
        assertThat(draft.get("status").asText()).isEqualTo("DRAFT");
        request("GET", postPath, null, null, 404);

        JsonNode waiting = request("POST", postPath + "/submit", writer,
                content(version(draft), "Bản đầu", category, tag, media), 200);
        assertThat(request("GET", "/posts/review-queue", reviewer, null, 200).get("items").size()).isEqualTo(1);
        request("PUT", postPath + "/draft", writer, content(version(waiting), "Đổi sớm", category, tag, media), 409);
        request("POST", postPath + "/review", reviewer, decision(waiting, true, ""), 409);

        HttpRequest qtvClaim = jsonRequest("POST", postPath + "/claim", reviewer, claim(waiting));
        HttpRequest adminClaim = jsonRequest("POST", postPath + "/claim", admin, claim(waiting));
        var first = client.sendAsync(qtvClaim, HttpResponse.BodyHandlers.ofString());
        var second = client.sendAsync(adminClaim, HttpResponse.BodyHandlers.ofString());
        CompletableFuture.allOf(first, second).join();
        assertThat(List.of(first.join().statusCode(), second.join().statusCode())).containsExactlyInAnyOrder(200, 409);

        JsonNode mine = request("GET", postPath, writer, null, 200);
        assertThat(mine.get("reviewClaim").get("reviewer").get("id").isTextual()).isTrue();
        JsonNode taken = request("POST", postPath + "/claim", admin, claim(mine), 200);
        request("POST", postPath + "/review", reviewer, decision(taken, true, ""), 409);
        JsonNode published = request("POST", postPath + "/review", admin, decision(taken, true, ""), 200);
        String currentId = published.get("publishedRevision").get("id").asText();
        JsonNode publicPost = request("GET", postPath, null, null, 200);
        assertThat(publicPost.has("reviewClaim")).isFalse();
        assertThat(publicPost.get("publishedRevision").has("reviewer")).isFalse();
        assertThat(request("GET", "/posts?tagIds=" + tag, null, null, 200).get("items").size()).isEqualTo(1);

        JsonNode outside = request("POST", postPath + "/submit", writer,
                content(version(published), "Bản ngoài scope", otherCategory, tag, media), 200);
        assertThat(request("GET", "/posts/review-queue", reviewer, null, 200).get("items").isEmpty()).isTrue();
        request("POST", postPath + "/claim", reviewer, claim(outside), 403);
        JsonNode adminReview = request("POST", postPath + "/claim", admin, claim(outside), 200);
        request("POST", postPath + "/review", admin, decision(adminReview, false, " "), 400);
        JsonNode rejected = request("POST", postPath + "/review", admin, decision(adminReview, false, "Chọn lại chuyên mục"), 200);
        JsonNode authorView = request("GET", postPath, writer, null, 200);
        assertThat(authorView.get("reviewClaim").get("rejectionReason").asText()).isEqualTo("Chọn lại chuyên mục");
        assertThat(authorView.get("publishedRevision").get("id").asText()).isEqualTo(currentId);
        request("GET", postPath + "/revisions/" + rejected.get("pendingRevision").get("id").asText(), null, null, 404);

        JsonNode edit = request("POST", postPath + "/submit", writer,
                content(version(rejected), "Bản mới", category, tag, null), 200);
        JsonNode before = request("GET", postPath, null, null, 200);
        assertThat(before.get("publishedRevision").get("title").asText()).isEqualTo("Bản đầu");
        assertThat(before.get("pendingRevision").isNull()).isTrue();
        JsonNode editClaim = request("POST", postPath + "/claim", reviewer, claim(edit), 200);
        JsonNode released = request("POST", postPath + "/release-claim", reviewer, claim(editClaim), 200);
        request("POST", postPath + "/review", reviewer, decision(released, true, ""), 409);
        JsonNode reclaimed = request("POST", postPath + "/claim", reviewer, claim(released), 200);
        request("POST", postPath + "/review", reviewer, decision(reclaimed, true, ""), 200);
        JsonNode history = request("GET", postPath + "/revisions", null, null, 200);
        assertThat(history.size()).isEqualTo(1);
        assertThat(history.get(0).get("title").asText()).isEqualTo("Bản đầu");
        assertThat(history.get(0).get("media").get(0).get("id").asText()).isEqualTo(media);
        assertThat(history.get(0).has("reviewer")).isFalse();

        String ownPath = "/posts/" + UUID.randomUUID();
        JsonNode own = request("POST", ownPath + "/submit", admin, content(0, "Bài của Admin", category, tag, null), 200);
        JsonNode ownClaim = request("POST", ownPath + "/claim", admin, claim(own), 200);
        request("POST", ownPath + "/review", admin, decision(ownClaim, true, ""), 200);

        String refresh = author.get("refreshToken").asText();
        JsonNode rotated = request("POST", "/auth/refresh", null, Map.of("refreshToken", refresh), 200);
        request("POST", "/auth/refresh", null, Map.of("refreshToken", refresh), 401);
        request("GET", "/posts/mine", accessToken(rotated), null, 401);
    }

    private JsonNode login(String address) throws Exception {
        return request("POST", "/auth/login", null, Map.of("email", address, "password", PASSWORD), 200);
    }

    private JsonNode register(String address, String username, AtomicReference<String> otp) throws Exception {
        JsonNode started = request("POST", "/auth/register/start", null,
                Map.of("email", address, "username", username, "password", PASSWORD), 200);
        return request("POST", "/auth/register/complete", null,
                Map.of("transactionToken", started.get("transactionToken").asText(), "otp", otp.get()), 200);
    }

    private String createCategory(String admin, String name, String slug, int order) throws Exception {
        return request("POST", "/admin/categories", admin, Map.of("name", name, "slug", slug,
                "status", "ACTIVE", "sortOrder", order), 201).get("id").asText();
    }

    private Map<String, Object> content(long version, String title, String category, String tag, String media) {
        Map<String, Object> text = Map.of("id", "text", "type", "text", "text", title, "bold", false, "italic", false);
        List<Map<String, Object>> blocks = media == null ? List.of(text) : List.of(text,
                Map.of("id", "picture", "type", "image", "text", "", "mediaId", media, "bold", false, "italic", false));
        return Map.of("baseVersion", version, "title", title, "body", Map.of("blocks", blocks),
                "categoryId", category, "tagIds", List.of(tag), "spoiler", false);
    }

    private Map<String, Object> claim(JsonNode post) {
        return Map.of("baseVersion", version(post), "revisionId", post.get("pendingRevision").get("id").asText());
    }

    private Map<String, Object> decision(JsonNode post, boolean approve, String reason) {
        Map<String, Object> payload = new LinkedHashMap<>(claim(post));
        payload.put("approve", approve);
        payload.put("reason", reason);
        return payload;
    }

    private long version(JsonNode post) {
        return post.get("version").asLong();
    }

    private String accessToken(JsonNode session) {
        return session.get("accessToken").asText();
    }

    private JsonNode upload(String token, String category) throws Exception {
        String boundary = "btl-integration";
        var body = new ByteArrayOutputStream();
        body.writeBytes(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"categoryId\"\r\n\r\n"
                + category + "\r\n--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"demo.png\""
                + "\r\nContent-Type: image/png\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        body.writeBytes(Base64.getDecoder().decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+TxMwAAAAASUVORK5CYII="));
        body.writeBytes(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        var request = HttpRequest.newBuilder(api("/posts/media"))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray())).build();
        return read(request, 200);
    }

    private HttpRequest jsonRequest(String method, String path, String token, Object body) {
        var request = HttpRequest.newBuilder(api(path)).timeout(Duration.ofSeconds(12));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.header("Content-Type", "application/json");
        return request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
    }

    private JsonNode request(String method, String path, String token, Object body, int expected) throws Exception {
        return read(jsonRequest(method, path, token, body), expected);
    }

    private JsonNode read(HttpRequest request, int expected) throws Exception {
        var response = client.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as("%s %s: %s", request.method(), request.uri().getPath(), response.body())
                .isEqualTo(expected);
        return response.body().isBlank() ? null : json.readTree(response.body());
    }

    private URI api(String path) {
        return URI.create("http://127.0.0.1:" + port + "/api/v1" + path);
    }

    private static KeyPair createKeys() {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}
