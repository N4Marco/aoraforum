package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import com.n4marco.aoraforumbackend.integration.mail.service.EmailSender;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import jakarta.servlet.Filter;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.sql.DriverManager;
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
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
class ProfileWorkflowTest {
    private static final String PASSWORD = "Profile!Test123";
    private static final KeyPair KEYS = keys();

    @Container
    static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @Autowired WebApplicationContext context;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @MockitoBean EmailSender email;
    @MockitoBean R2StorageService storage;
    private MockMvc mvc;
    private final AtomicReference<String> otp = new AtomicReference<>();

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
        properties.add("app.jwt.issuer", () -> "profile-test");
        properties.add("app.jwt.audience", () -> "profile-test-client");
        properties.add("app.auth.otp-pepper", () -> "profile-test-otp-pepper");
        properties.add("app.cors.allowed-origins[0]", () -> "http://localhost");
        properties.add("app.email.provider", () -> "smtp");
        properties.add("app.email.from", () -> "test@example.com");
        properties.add("app.seed-admin.email", () -> "profile-admin@example.com");
        properties.add("app.seed-admin.username", () -> "profile-admin");
        properties.add("app.seed-admin.password", () -> PASSWORD);
    }

    @BeforeEach
    void prepare() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class)).build();
        doAnswer(call -> {
            EmailMessage message = call.getArgument(0);
            var digits = Pattern.compile("\\b[0-9]{6}\\b").matcher(message.textBody());
            assertThat(digits.find()).isTrue();
            otp.set(digits.group());
            return null;
        }).when(email).send(any(EmailMessage.class));
        when(storage.url(anyString())).thenAnswer(call -> "https://media.example.com/" + call.getArgument(0));
    }

    @Test
    void updatesOnlyOwnProfileAndKeepsPrivateFieldsOutOfPublicResponses() throws Exception {
        request("GET", "/profiles/me", null, null, 401);
        JsonNode author = register();
        JsonNode other = register();
        String token = token(author);
        String id = author.get("user").get("id").asText();
        JsonNode original = request("GET", "/profiles/me", token, null, 200);
        assertThat(original.get("displayName").asText()).isEqualTo(author.get("user").get("username").asText());
        assertThat(original.get("gender").asText()).isEqualTo("UNDISCLOSED");

        String username = "renamed-" + UUID.randomUUID();
        Map<String, Object> update = profile(username, "Tên hiển thị mới");
        update.put("id", other.get("user").get("id").asText());
        JsonNode own = request("PUT", "/profiles/me", token, update, 200);
        assertThat(own.get("id").asText()).isEqualTo(id);
        assertThat(own.get("email").asText()).isEqualTo(original.get("email").asText());
        JsonNode visible = request("GET", "/profiles/public/" + id, null, null, 200);
        assertThat(visible.get("displayName").asText()).isEqualTo("Tên hiển thị mới");
        assertThat(visible.has("email")).isFalse();
        assertThat(visible.has("dateOfBirth")).isFalse();
        assertThat(visible.has("gender")).isFalse();
        assertThat(request("GET", "/profiles/me", token(other), null, 200).get("displayName").asText())
                .isEqualTo(other.get("user").get("username").asText());

        request("PUT", "/profiles/me", token, profile(other.get("user").get("username").asText(), "Không lưu"), 409);
        Map<String, Object> invalid = profile(username, "Không lưu");
        invalid.put("dateOfBirth", "2999-01-01");
        request("PUT", "/profiles/me", token, invalid, 400);
        assertThat(request("GET", "/profiles/me", token, null, 200).get("displayName").asText())
                .isEqualTo("Tên hiển thị mới");

        var image = new MockMultipartFile("file", "avatar.png", "image/png", image(80, 80));
        var uploaded = mvc.perform(MockMvcRequestBuilders.multipart("/api/v1/profiles/me/avatar")
                .file(image).header("Authorization", "Bearer " + token)).andReturn().getResponse();
        assertThat(uploaded.getStatus()).isEqualTo(200);
        String avatar = json.readTree(uploaded.getContentAsString()).get("avatarUrl").asText();
        assertThat(avatar).startsWith("https://media.example.com/btl/avatars/" + id + "/");
        assertThat(request("GET", "/profiles/public/" + id, null, null, 200).get("avatarUrl").asText()).isEqualTo(avatar);
        var spoofed = new MockMultipartFile("file", "fake.jpg", "image/jpeg", image(10, 10));
        assertThat(mvc.perform(MockMvcRequestBuilders.multipart("/api/v1/profiles/me/avatar")
                .file(spoofed).header("Authorization", "Bearer " + token)).andReturn().getResponse().getStatus()).isEqualTo(400);
        assertThat(request("GET", "/profiles/me", token, null, 200).get("avatarUrl").asText()).isEqualTo(avatar);

        String address = own.get("email").asText();
        JsonNode login = request("POST", "/auth/login", null, Map.of("email", address, "password", PASSWORD), 200);
        assertThat(login.get("user").get("username").asText()).isEqualTo(username);
        assertThat(login.get("user").get("displayName").asText()).isEqualTo("Tên hiển thị mới");
        assertThat(login.get("user").get("avatarUrl").asText()).isEqualTo(avatar);
        assertThat(request("DELETE", "/profiles/me/avatar", token, null, 200).get("avatarUrl").isNull()).isTrue();
        request("GET", "/profiles/public/" + UUID.randomUUID(), null, null, 404);
    }

    @Test
    void publicAuthorFeedKeepsPublishedContentWhileAnEditIsPrivate() throws Exception {
        JsonNode writer = register();
        JsonNode other = register();
        String authorId = writer.get("user").get("id").asText();
        request("PUT", "/profiles/me", token(writer), profile("public-" + UUID.randomUUID(), "Tác giả công khai"), 200);
        String admin = token(request("POST", "/auth/login", null,
                Map.of("email", "profile-admin@example.com", "password", PASSWORD), 200));
        String slug = "profile-" + UUID.randomUUID();
        String category = request("POST", "/admin/categories", admin, Map.of(
                "name", slug, "slug", slug, "status", "ACTIVE", "sortOrder", 0), 201).get("id").asText();
        String path = "/posts/" + UUID.randomUUID();
        JsonNode published = publish(path, token(writer), admin, category, "Nội dung công khai");
        request("PUT", path + "/draft", token(writer), content(published.get("version").asLong(), category, "Bản sửa riêng tư"), 200);
        request("PUT", "/posts/" + UUID.randomUUID() + "/draft", token(writer), content(0, category, "Nháp riêng tư"), 200);
        publish("/posts/" + UUID.randomUUID(), token(other), admin, category, "Bài của người khác");
        JsonNode result = request("GET", "/profiles/public/" + authorId + "/posts", null, null, 200);
        assertThat(result.get("items").size()).isEqualTo(1);
        assertThat(result.get("items").get(0).get("title").asText()).isEqualTo("Nội dung công khai");
        assertThat(result.get("items").get(0).get("author").get("displayName").asText()).isEqualTo("Tác giả công khai");
        assertThat(result.toString()).doesNotContain("Bản sửa riêng tư", "Nháp riêng tư", "Bài của người khác");
    }

    @Test
    void concurrentUsernameClaimsHaveOnlyOneWinner() throws Exception {
        JsonNode first = register();
        JsonNode second = register();
        String username = "unique-" + UUID.randomUUID();
        var left = CompletableFuture.supplyAsync(() -> updateStatus(token(first), username));
        var right = CompletableFuture.supplyAsync(() -> updateStatus(token(second), username));
        assertThat(List.of(left.join(), right.join())).containsExactlyInAnyOrder(200, 409);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users WHERE lower(username) = lower(?)", Integer.class, username))
                .isEqualTo(1);
    }

    @Test
    void migrationBackfillsExistingUsersWithoutReplacingTheirData() throws Exception {
        Flyway.configure().dataSource(DATABASE.getJdbcUrl(), DATABASE.getUsername(), DATABASE.getPassword())
                .schemas("profile_upgrade").defaultSchema("profile_upgrade").target("1").load().migrate();
        UUID id = UUID.randomUUID();
        try (var connection = DriverManager.getConnection(DATABASE.getJdbcUrl(), DATABASE.getUsername(), DATABASE.getPassword());
             var insert = connection.prepareStatement("INSERT INTO profile_upgrade.users (id, email, username) VALUES (?, ?, ?)")) {
            insert.setObject(1, id);
            insert.setString(2, "existing@example.com");
            insert.setString(3, "existing-user");
            insert.executeUpdate();
        }
        Flyway.configure().dataSource(DATABASE.getJdbcUrl(), DATABASE.getUsername(), DATABASE.getPassword())
                .schemas("profile_upgrade").defaultSchema("profile_upgrade").load().migrate();
        assertThat(jdbc.queryForObject("SELECT display_name FROM profile_upgrade.user_profiles WHERE user_id = ?", String.class, id))
                .isEqualTo("existing-user");
        assertThat(jdbc.queryForObject("SELECT email FROM profile_upgrade.users WHERE id = ?", String.class, id))
                .isEqualTo("existing@example.com");
    }

    private int updateStatus(String token, String username) {
        try {
            return mvc.perform(MockMvcRequestBuilders.put("/api/v1/profiles/me")
                    .header("Authorization", "Bearer " + token).contentType("application/json")
                    .content(json.writeValueAsString(profile(username, "Người dùng")))).andReturn().getResponse().getStatus();
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        }
    }

    private JsonNode register() throws Exception {
        String username = "user-" + UUID.randomUUID();
        JsonNode start = request("POST", "/auth/register/start", null,
                Map.of("email", username + "@example.com", "username", username, "password", PASSWORD), 200);
        return request("POST", "/auth/register/complete", null,
                Map.of("transactionToken", start.get("transactionToken").asText(), "otp", otp.get()), 200);
    }

    private JsonNode publish(String path, String writer, String admin, String category, String title) throws Exception {
        JsonNode waiting = request("POST", path + "/submit", writer, content(0, category, title), 200);
        JsonNode claimed = request("POST", path + "/claim", admin, Map.of("baseVersion", waiting.get("version").asLong(),
                "revisionId", waiting.get("pendingRevision").get("id").asText()), 200);
        return request("POST", path + "/review", admin, Map.of("baseVersion", claimed.get("version").asLong(),
                "revisionId", claimed.get("pendingRevision").get("id").asText(), "approve", true, "reason", ""), 200);
    }

    private Map<String, Object> profile(String username, String displayName) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("username", username);
        request.put("displayName", displayName);
        request.put("bio", "Giới thiệu công khai");
        request.put("dateOfBirth", "2000-01-01");
        request.put("gender", "UNDISCLOSED");
        return request;
    }

    private Map<String, Object> content(long version, String category, String title) {
        return Map.of("baseVersion", version, "title", title, "categoryId", category, "tagIds", List.of(),
                "body", Map.of("blocks", List.of(Map.of("id", "text", "type", "text", "text", title,
                        "bold", false, "italic", false))), "spoiler", false);
    }

    private JsonNode request(String method, String path, String token, Object body, int expected) throws Exception {
        MockHttpServletRequestBuilder request = MockMvcRequestBuilders.request(HttpMethod.valueOf(method), "/api/v1" + path);
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.contentType("application/json").content(json.writeValueAsString(body));
        var response = mvc.perform(request).andReturn().getResponse();
        assertThat(response.getStatus()).as(method + " " + path
                + (response.getStatus() >= 400 ? ": " + response.getContentAsString() : "")).isEqualTo(expected);
        return json.readTree(response.getContentAsString());
    }

    private static String token(JsonNode response) { return response.get("accessToken").asText(); }

    static byte[] image(int width, int height) throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", output);
        return output.toByteArray();
    }

    private static KeyPair keys() {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (Exception failure) { throw new IllegalStateException(failure); }
    }
}
