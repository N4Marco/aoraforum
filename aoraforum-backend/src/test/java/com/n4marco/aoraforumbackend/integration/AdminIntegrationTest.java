package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.modules.administration.dto.AccountRoleRequest;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsRequest;
import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationCase;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class AdminIntegrationTest extends BusinessIntegrationSupport {

    @Test
    @DisplayName("Cấp moderator theo chuyên mục thu hồi phiên và ghi nhận thay đổi")
    void grantingCategoryModeratorChangesPermissionsRevokesSessionsAndCreatesNotificationAndAudit() {
        var parent = category(null);
        var child = category(parent.id());
        var outside = category(null);
        UUID session = activeSession(OTHER);
        var before = accounts.detail(ADMIN, OTHER);
        var after = accounts.changeRoles(ADMIN, OTHER, role("MODERATOR", RoleScopeType.CATEGORY,
                Set.of(parent.id()), before.permissionVersion(), null));
        assertThat(after.roles()).contains("MODERATOR", "USER");
        assertThat(after.permissionVersion()).isNotEqualTo(before.permissionVersion());
        assertThat(after.assignments()).hasSize(1);
        assertThat(after.assignments().get(0).categoryId()).isEqualTo(parent.id());
        assertThat(access.canReview(OTHER, child.id())).isTrue();
        assertThat(access.canReview(OTHER, outside.id())).isFalse();
        assertThat(jdbc.queryForObject("SELECT status FROM auth_sessions WHERE id = ?", String.class, session)).isEqualTo("REVOKED");
        assertThat(jdbc.queryForObject("SELECT revoke_reason FROM auth_sessions WHERE id = ?", String.class, session)).isEqualTo("PERMISSION_CHANGED");
        assertThat(number("SELECT count(*) FROM notifications WHERE recipient_id = ? AND notification_type = 'PERMISSION_CHANGED'", OTHER)).isEqualTo(1);
        assertThat(number("SELECT count(*) FROM audit_logs WHERE target_id = ? AND action = 'role:change'", OTHER)).isEqualTo(1);
    }

    @Test
    @DisplayName("Hạ moderator toàn cục về thành viên thu hồi quyền")
    void globalModeratorCanBeDowngradedToImplicitUserAndAllAssignmentsAreRevoked() {
        var category = category(null);
        var before = accounts.detail(ADMIN, OTHER);
        var granted = accounts.changeRoles(ADMIN, OTHER, role("MODERATOR", RoleScopeType.GLOBAL, Set.of(), before.permissionVersion(), Instant.now().plusSeconds(3600)));
        assertThat(access.canReview(OTHER, category.id())).isTrue();
        var downgraded = accounts.changeRoles(ADMIN, OTHER, role("USER", RoleScopeType.GLOBAL, Set.of(), granted.permissionVersion(), null));
        assertThat(downgraded.roles()).containsExactly("USER");
        assertThat(downgraded.assignments()).isEmpty();
        assertThat(access.canReview(OTHER, category.id())).isFalse();
        assertThat(number("SELECT count(*) FROM role_assignments WHERE user_id = ? AND revoked_at IS NOT NULL", OTHER)).isEqualTo(1);
    }

    @Test
    @DisplayName("Version quyền cũ không thay đổi quyền hoặc phiên")
    void stalePermissionVersionRollsBackRoleSessionAndNotificationChanges() {
        var before = accounts.detail(ADMIN, OTHER);
        var current = accounts.changeRoles(ADMIN, OTHER, role("MODERATOR", RoleScopeType.GLOBAL, Set.of(), before.permissionVersion(), null));
        UUID session = activeSession(OTHER);
        long notifications = number("SELECT count(*) FROM notifications");
        assertError("ERR_ROLE_VERSION", () -> accounts.changeRoles(ADMIN, OTHER, role("USER", RoleScopeType.GLOBAL, Set.of(), before.permissionVersion(), null)));
        assertThat(accounts.detail(ADMIN, OTHER).permissionVersion()).isEqualTo(current.permissionVersion());
        assertThat(jdbc.queryForObject("SELECT status FROM auth_sessions WHERE id = ?", String.class, session)).isEqualTo("ACTIVE");
        assertThat(number("SELECT count(*) FROM notifications")).isEqualTo(notifications);
    }

    @Test
    @DisplayName("Bảo vệ tài khoản và giới hạn thao tác quản trị")
    void roleAdministrationProtectsSelfOtherAdminsAndInactiveTargetsAndRejectsNonAdmins() {
        var self = accounts.detail(ADMIN, ADMIN);
        assertError("ERR_ROLE_TARGET", () -> accounts.changeRoles(ADMIN, ADMIN, role("USER", RoleScopeType.GLOBAL, Set.of(), self.permissionVersion(), null)));
        transaction.executeWithoutResult(status -> grantFixture(OTHER, "ADMIN", RoleScopeType.GLOBAL, null));
        var secondAdmin = accounts.detail(ADMIN, OTHER);
        assertError("ERR_ROLE_TARGET", () -> accounts.changeRoles(ADMIN, OTHER, role("USER", RoleScopeType.GLOBAL, Set.of(), secondAdmin.permissionVersion(), null)));
        transaction.executeWithoutResult(status -> users.findById(AUTHOR).orElseThrow().requestDeletion(Instant.now()));
        var pending = accounts.detail(ADMIN, AUTHOR);
        assertError("ERR_ROLE_TARGET", () -> accounts.changeRoles(ADMIN, AUTHOR, role("MODERATOR", RoleScopeType.GLOBAL, Set.of(), pending.permissionVersion(), null)));
        assertError("ERR_ADMIN_REQUIRED", () -> accounts.detail(MODERATOR, AUTHOR));
        assertError("ERR_ADMIN_REQUIRED", () -> settings.get(MODERATOR));
        assertThat(number("SELECT count(*) FROM audit_logs WHERE action = 'role:change'")).isZero();
    }

    @Test
    @DisplayName("Phạm vi hoặc thời hạn sai không thay đổi quyền")
    void invalidRoleScopesCategoriesAndExpiryDoNotChangePermissions() {
        var category = category(null);
        var before = accounts.detail(ADMIN, OTHER);
        List<AccountRoleRequest> invalid = List.of(
                role("MODERATOR", RoleScopeType.CATEGORY, Set.of(), before.permissionVersion(), null),
                role("MODERATOR", RoleScopeType.CATEGORY, Set.of(UUID.randomUUID()), before.permissionVersion(), null),
                role("MODERATOR", RoleScopeType.GLOBAL, Set.of(category.id()), before.permissionVersion(), null),
                role("USER", RoleScopeType.CATEGORY, Set.of(category.id()), before.permissionVersion(), null),
                role("USER", RoleScopeType.GLOBAL, Set.of(), before.permissionVersion(), Instant.now().plusSeconds(3600)),
                role("MODERATOR", RoleScopeType.GLOBAL, Set.of(), before.permissionVersion(), Instant.EPOCH));
        for (var request : invalid) assertError("ERR_ROLE_VALIDATION", () -> accounts.changeRoles(ADMIN, OTHER, request));
        assertThat(accounts.detail(ADMIN, OTHER).permissionVersion()).isEqualTo(before.permissionVersion());
        assertThat(number("SELECT count(*) FROM role_assignments WHERE user_id = ?", OTHER)).isZero();
        assertThat(number("SELECT count(*) FROM notifications")).isZero();
    }

    @Test
    @DisplayName("Lưu cấu hình giữ danh sách media và chặn dữ liệu sai")
    void systemSettingsPersistLimitsPreserveMediaAllowlistAndRejectStaleOrInconsistentUpdates() {
        var before = settings.get(ADMIN);
        settings.update(ADMIN, new SystemSettingsRequest(3, 5242880, 2, 104857600, 2, 10, before.version()));
        var loaded = settings.get(ADMIN);
        assertThat(loaded.maxMediaCount()).isEqualTo(3);
        assertThat(loaded.maxVideoCount()).isEqualTo(2);
        assertThat(loaded.version()).isNotEqualTo(before.version());
        assertThat(jdbc.queryForObject("SELECT value -> 'videoMimeTypes' FROM system_configs WHERE key = 'media.post'", String.class))
                .contains("video/mp4", "video/quicktime");
        assertError("ERR_SYSTEM_CONFIG_VERSION", () -> settings.update(ADMIN, settingsRequest(before, 4, 50)));
        assertError("ERR_SYSTEM_CONFIG_VALIDATION", () -> settings.update(ADMIN,
                new SystemSettingsRequest(1, 5242880, 2, 104857600, 2, 10, loaded.version())));
        assertThat(settings.get(ADMIN)).isEqualTo(loaded);
        assertThat(number("SELECT count(*) FROM audit_logs WHERE action = 'system-config:update'")).isEqualTo(1);
    }

    @Test
    @DisplayName("Version sau lưu dùng được cho lần sửa tiếp theo")
    void savedSettingsVersionCanBeUsedForTheNextEditWithoutReloading() {
        var initial = settings.get(ADMIN);
        var saved = settings.update(ADMIN,
                new SystemSettingsRequest(3, 5242880, 2, 104857600, 2, 10, initial.version()));

        assertThatCode(() -> settings.update(ADMIN,
                new SystemSettingsRequest(4, 5242880, 2, 104857600, 2, 10, saved.version())))
                .as("Version returned by save must allow the next edit when no other actor changed settings")
                .doesNotThrowAnyException();
        assertThat(settings.get(ADMIN).maxMediaCount()).isEqualTo(4);
    }

    @Test
    @DisplayName("Giảm giới hạn ghim và cập nhật vụ báo cáo đang mở")
    void reducingLimitsRevokesOverflowPinsAndRecalculatesOnlyOpenReportCases() {
        var category = category(null);
        var first = publish(category.id());
        var second = publish(category.id());
        posts.feature(first.id(), ADMIN, feature(first.version(), true, "category"));
        posts.feature(second.id(), ADMIN, feature(second.version(), true, "category"));
        transaction.executeWithoutResult(status -> {
            var open = new ModerationCase();
            open.setTargetId(first.id());
            open.setReportCount(3);
            cases.save(open);
            var resolved = new ModerationCase();
            resolved.setTargetId(second.id());
            resolved.setStatus("RESOLVED");
            resolved.setResolvedAt(Instant.now());
            resolved.setReportCount(3);
            cases.save(resolved);
        });
        var before = settings.get(ADMIN);
        settings.update(ADMIN, settingsRequest(before, 1, 2));
        assertThat(query.featured(category.id())).hasSize(1);
        assertThat(number("SELECT count(*) FROM featured_posts WHERE position >= 1 AND revoked_at IS NULL")).isZero();
        assertThat(jdbc.queryForObject("SELECT moderation_status FROM content_items WHERE id = ?", String.class, first.id())).isEqualTo("REPORTED");
        assertThat(jdbc.queryForObject("SELECT moderation_status FROM content_items WHERE id = ?", String.class, second.id())).isEqualTo("CLEAN");
    }

}
