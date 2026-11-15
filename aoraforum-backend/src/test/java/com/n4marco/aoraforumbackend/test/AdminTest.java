package com.n4marco.aoraforumbackend.test;

import com.n4marco.aoraforumbackend.core.entity.SystemConfig;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountRoleRequest;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsRequest;
import com.n4marco.aoraforumbackend.modules.administration.service.AccountAdministrationService;
import com.n4marco.aoraforumbackend.modules.administration.service.SystemSettingsService;
import com.n4marco.aoraforumbackend.modules.auth.entity.Role;
import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthorizationSnapshot;
import com.n4marco.aoraforumbackend.modules.auth.service.RoleAuthorizationService;
import com.n4marco.aoraforumbackend.modules.content.entity.ContentItem;
import com.n4marco.aoraforumbackend.modules.content.entity.FeaturedPost;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentItemRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.FeaturedPostRepository;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationCase;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationCaseRepository;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminTest {
    private final UUID adminActor = UUID.fromString("00000000-0000-4000-8000-000000000002");

    @Mock private SystemConfigRepository adminConfigs;
    @Mock private PostAccessService adminAccess;
    @Mock private AuditLogRepository adminAudits;
    @Mock private ModerationCaseRepository adminCases;
    @Mock private ContentItemRepository adminContent;
    @Mock private FeaturedPostRepository adminFeatured;
    @Mock private UserRepository adminUsers;
    @Mock private RoleRepository adminRoles;
    @Mock private RoleAssignmentRepository adminAssignments;
    @Mock private RoleAuthorizationService adminAuthorization;
    @Mock private ProfileRepository adminProfiles;
    @Mock private CategoryRepository adminCategories;
    @Mock private MediaService adminMedia;
    @Mock private AuthService adminAuth;
    @Mock private AccountRestrictionRepository adminRestrictions;

    private SystemSettingsService adminSettings;
    private AccountAdministrationService adminAccounts;
    private SystemConfig adminMediaConfig;

    @BeforeEach
    void setUp() {
        adminSettings = new SystemSettingsService(adminConfigs, adminAccess, adminAudits,
                adminCases, adminContent, adminFeatured);
        adminAccounts = new AccountAdministrationService(adminUsers, adminRoles, adminAssignments,
                adminAuthorization, adminAccess, adminProfiles, adminCategories, adminMedia,
                adminAuth, adminAudits, adminRestrictions);
    }

    @Test
    @DisplayName("Chỉ admin được đọc và sửa cấu hình")
    void adminSystemSettingsRequireAdminBeforeReadingOrWritingConfiguration() {
        assertThatThrownBy(() -> adminSettings.get(adminActor))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThatThrownBy(() -> adminSettings.update(adminActor,
                adminSettingsRequest(6, 1, 3, 3, "stale")))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ADMIN_REQUIRED"));
        verifyNoInteractions(adminConfigs, adminAudits, adminFeatured, adminCases);
    }

    @Test
    @DisplayName("Version cũ không thay đổi cấu hình")
    void adminStaleSystemSettingsVersionDoesNotMutateConfiguration() {
        adminPrepareSettings();

        assertThatThrownBy(() -> adminSettings.update(adminActor,
                adminSettingsRequest(8, 2, 5, 4, "stale")))
                .isInstanceOfSatisfying(AuthException.class, failure -> {
                    assertThat(failure.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(failure.getErrorCode()).isEqualTo("ERR_SYSTEM_CONFIG_VERSION");
                });
        assertThat(adminMediaConfig.getValue().get("maxCount")).isEqualTo(6);
        assertThat(adminMediaConfig.getUpdatedBy()).isNull();
        verify(adminConfigs, never()).flush();
        verifyNoInteractions(adminAudits, adminCases, adminFeatured);
    }

    @Test
    @DisplayName("Số video không vượt tổng media")
    void adminVideoLimitCannotExceedTheTotalMediaLimit() {
        adminPrepareSettings();

        assertThatThrownBy(() -> adminSettings.update(adminActor,
                adminSettingsRequest(2, 3, 3, 3, adminSettingsVersion())))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_SYSTEM_CONFIG_VALIDATION"));
        assertThat(adminMediaConfig.getValue().get("maxVideoCount")).isEqualTo(1);
        verify(adminConfigs, never()).flush();
        verifyNoInteractions(adminAudits, adminCases, adminFeatured);
    }

    @Test
    @DisplayName("Giảm giới hạn ghim gỡ các vị trí dư")
    void adminLoweringFeaturedLimitRevokesOverflowPinsAndPreservesOtherMediaSettings() {
        adminPrepareSettings();
        FeaturedPost firstOverflow = FeaturedPost.create(UUID.randomUUID(), adminActor, "home", 1);
        FeaturedPost secondOverflow = FeaturedPost.create(UUID.randomUUID(), adminActor, "category", 3);
        when(adminFeatured.findByRevokedAtIsNullAndPositionGreaterThanEqual(1))
                .thenReturn(List.of(firstOverflow, secondOverflow));

        var result = adminSettings.update(adminActor,
                adminSettingsRequest(8, 2, 1, 3, adminSettingsVersion()));

        assertThat(result.maxFeatured()).isEqualTo(1);
        assertThat(result.maxMediaCount()).isEqualTo(8);
        assertThat(firstOverflow.getRevokedAt()).isNotNull();
        assertThat(secondOverflow.getRevokedAt()).isNotNull();
        assertThat(adminMediaConfig.getValue()).containsEntry("retainedSetting", "keep");
        assertThat(adminMediaConfig.getUpdatedBy()).isEqualTo(adminActor);
        verify(adminConfigs).flush();
        verify(adminAudits).save(any());
        verifyNoInteractions(adminCases);
    }

    @Test
    @DisplayName("Đổi ngưỡng báo cáo cập nhật các vụ đang mở")
    void adminChangingReportThresholdReevaluatesOpenCasesInBothDirections() {
        adminPrepareSettings();
        ContentItem below = ContentItem.create(UUID.randomUUID(), adminActor);
        below.moderate("REPORTED");
        ContentItem above = ContentItem.create(UUID.randomUUID(), adminActor);
        ModerationCase first = new ModerationCase();
        first.setTargetId(below.getId());
        first.setReportCount(3);
        ModerationCase second = new ModerationCase();
        second.setTargetId(above.getId());
        second.setReportCount(4);
        when(adminCases.findByStatus("OPEN")).thenReturn(List.of(first, second));
        when(adminContent.findById(below.getId())).thenReturn(Optional.of(below));
        when(adminContent.findById(above.getId())).thenReturn(Optional.of(above));

        adminSettings.update(adminActor, adminSettingsRequest(6, 1, 3, 4, adminSettingsVersion()));

        assertThat(below.getModerationStatus()).isEqualTo("CLEAN");
        assertThat(above.getModerationStatus()).isEqualTo("REPORTED");
        verify(adminAudits).save(any());
    }

    @Test
    @DisplayName("Giữ ngưỡng không xử lý lại vụ việc")
    void adminUnchangedReportThresholdDoesNotReprocessModerationCases() {
        adminPrepareSettings();

        adminSettings.update(adminActor, adminSettingsRequest(8, 2, 3, 3, adminSettingsVersion()));

        verifyNoInteractions(adminCases, adminContent, adminFeatured);
        verify(adminConfigs).flush();
        verify(adminAudits).save(any());
    }

    @Test
    @DisplayName("Người không phải admin không được đổi quyền")
    void adminNonAdminCannotChangeAccountRoles() {
        UUID target = UUID.randomUUID();

        assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, target,
                adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), null, "7")))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ADMIN_REQUIRED"));
        verifyNoInteractions(adminUsers, adminAssignments, adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Admin không được tự đổi quyền")
    void adminCannotChangeTheirOwnRoles() {
        User actor = adminUser(adminActor);
        adminPrepareAccount(actor, List.of("ADMIN", "USER"));

        assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, adminActor,
                adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), null, "7")))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ROLE_TARGET"));
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Bảo vệ admin khác và tài khoản chờ xóa")
    void adminCannotChangeRolesOfAnotherAdminOrAnAccountPendingDeletion() {
        User anotherAdmin = adminUser(UUID.randomUUID());
        User pending = adminUser(UUID.randomUUID());
        pending.requestDeletion(Instant.now());
        adminPrepareAccount(anotherAdmin, List.of("ADMIN", "USER"));
        adminPrepareAccount(pending, List.of("USER"));

        for (User target : List.of(anotherAdmin, pending)) {
            assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, target.getId(),
                    adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), null, "7")))
                    .isInstanceOfSatisfying(AuthException.class,
                            failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ROLE_TARGET"));
        }
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Version quyền cũ không thu hồi quyền hoặc phiên")
    void adminStalePermissionVersionDoesNotRevokeExistingRolesOrSessions() {
        User target = adminUser(UUID.randomUUID());
        adminPrepareAccount(target, List.of("USER"));

        assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, target.getId(),
                adminRoleRequest("MODERATOR", RoleScopeType.GLOBAL, Set.of(), null, "6")))
                .isInstanceOfSatisfying(AuthException.class, failure -> {
                    assertThat(failure.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(failure.getErrorCode()).isEqualTo("ERR_ROLE_VERSION");
                });
        verify(adminAssignments, never()).findByUserIdAndRevokedAtIsNull(any());
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Phạm vi quyền phải khớp role và chuyên mục")
    void adminRoleScopeMustMatchTheSelectedRoleAndCategories() {
        User target = adminUser(UUID.randomUUID());
        adminPrepareAccount(target, List.of("USER"));
        UUID category = UUID.randomUUID();
        List<AccountRoleRequest> invalid = List.of(
                adminRoleRequest("USER", RoleScopeType.CATEGORY, Set.of(category), null, "7"),
                adminRoleRequest("MODERATOR", RoleScopeType.CATEGORY, Set.of(), null, "7"),
                adminRoleRequest("MODERATOR", RoleScopeType.GLOBAL, Set.of(category), null, "7"),
                adminRoleRequest("MODERATOR", RoleScopeType.OWN, Set.of(), null, "7"));

        for (AccountRoleRequest request : invalid) {
            assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, target.getId(), request))
                    .isInstanceOfSatisfying(AuthException.class,
                            failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ROLE_VALIDATION"));
        }
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Thời hạn quyền phải hợp lệ")
    void adminRoleDeadlineMustBeInTheFutureAndCannotApplyToTheImplicitUserRole() {
        User target = adminUser(UUID.randomUUID());
        adminPrepareAccount(target, List.of("USER"));
        List<AccountRoleRequest> invalid = List.of(
                adminRoleRequest("MODERATOR", RoleScopeType.GLOBAL, Set.of(), Instant.EPOCH, "7"),
                adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), Instant.parse("2099-01-01T00:00:00Z"), "7"));

        for (AccountRoleRequest request : invalid) {
            assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, target.getId(), request))
                    .isInstanceOfSatisfying(AuthException.class,
                            failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_ROLE_VALIDATION"));
        }
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminAuth, adminAudits);
    }

    @Test
    @DisplayName("Cấp quyền theo chuyên mục và thu hồi phiên cũ")
    void adminCategoryModeratorReceivesOneAssignmentPerCategoryAndExistingSessionsAreRevoked() {
        User target = adminUser(UUID.randomUUID());
        adminPrepareAccount(target, List.of("USER"));
        Role moderator = mock(Role.class);
        CategoryEntity first = adminCategory(null, 0);
        CategoryEntity second = adminCategory(null, 1);
        Set<UUID> categories = Set.of(first.getId(), second.getId());
        Instant validUntil = Instant.parse("2099-01-01T00:00:00Z");
        when(adminCategories.findAllById(categories)).thenReturn(List.of(first, second));
        when(adminRoles.findByCode("MODERATOR")).thenReturn(Optional.of(moderator));
        when(adminUsers.findById(adminActor)).thenReturn(Optional.of(adminUser(adminActor)));

        adminAccounts.changeRoles(adminActor, target.getId(),
                adminRoleRequest("MODERATOR", RoleScopeType.CATEGORY, categories, validUntil, "7"));

        ArgumentCaptor<RoleAssignment> saved = ArgumentCaptor.forClass(RoleAssignment.class);
        verify(adminAssignments, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(RoleAssignment::getScopeCategoryId)
                .containsExactlyInAnyOrder(first.getId(), second.getId());
        assertThat(saved.getAllValues()).allSatisfy(assignment -> {
            assertThat(assignment.getScopeType()).isEqualTo(RoleScopeType.CATEGORY);
            assertThat(assignment.getValidUntil()).isEqualTo(validUntil);
            assertThat(assignment.getUser()).isSameAs(target);
            assertThat(assignment.getRole()).isSameAs(moderator);
        });
        verify(adminAuth).revokeSessionsAfterPermissionChange(target.getId());
        verify(adminAudits).save(any());
    }

    @Test
    @DisplayName("Hạ về thành viên thu hồi quyền đã cấp")
    void adminDowngradeToUserRevokesExplicitRolesWithoutCreatingAnotherAssignment() {
        User target = adminUser(UUID.randomUUID());
        adminPrepareAccount(target, List.of("MODERATOR", "USER"));
        RoleAssignment old = RoleAssignment.createGlobal(target, mock(Role.class), adminUser(adminActor), Instant.EPOCH);
        when(adminAssignments.findByUserIdAndRevokedAtIsNull(target.getId())).thenReturn(List.of(old));

        adminAccounts.changeRoles(adminActor, target.getId(),
                adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), null, "7"));

        assertThat(old.getRevokedAt()).isNotNull();
        verify(adminAssignments, never()).save(any());
        verifyNoInteractions(adminRoles);
        verify(adminAuth).revokeSessionsAfterPermissionChange(target.getId());
        verify(adminAudits).save(any());
    }

    @Test
    @DisplayName("Tài khoản không tồn tại không gây ghi dữ liệu")
    void adminChangingRolesForAMissingAccountFailsWithoutWrites() {
        when(adminAccess.isAdmin(adminActor)).thenReturn(true);
        UUID missing = UUID.randomUUID();

        assertThatThrownBy(() -> adminAccounts.changeRoles(adminActor, missing,
                adminRoleRequest("USER", RoleScopeType.GLOBAL, Set.of(), null, "7")))
                .isInstanceOfSatisfying(AuthException.class, failure -> {
                    assertThat(failure.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
                    assertThat(failure.getErrorCode()).isEqualTo("ERR_ACCOUNT_NOT_FOUND");
                });
        verifyNoInteractions(adminAssignments, adminAuth, adminAudits);
    }

    private CategoryEntity adminCategory(CategoryEntity parent, int order) {
        CategoryEntity category = CategoryEntity.create(UUID.randomUUID());
        category.update("Category", "category-" + category.getId(), null, parent, TaxonomyStatus.ACTIVE, order);
        return category;
    }

    private void adminPrepareSettings() {
        when(adminAccess.isAdmin(adminActor)).thenReturn(true);
        adminMediaConfig = adminConfig("media.post", Map.of("maxCount", 6, "maxImageBytes", 5_242_880,
                "maxVideoCount", 1, "maxVideoBytes", 104_857_600, "retainedSetting", "keep"));
        when(adminConfigs.findById("media.post")).thenReturn(Optional.of(adminMediaConfig));
        when(adminConfigs.findById("featured.max_per_route"))
                .thenReturn(Optional.of(adminConfig("featured.max_per_route", Map.of("value", 3))));
        when(adminConfigs.findById("moderation.report_count_threshold"))
                .thenReturn(Optional.of(adminConfig("moderation.report_count_threshold", Map.of("value", 3))));
    }

    private SystemConfig adminConfig(String key, Map<String, Object> value) {
        SystemConfig config = new SystemConfig();
        ReflectionTestUtils.setField(config, "key", key);
        ReflectionTestUtils.setField(config, "value", new LinkedHashMap<>(value));
        ReflectionTestUtils.setField(config, "updatedAt", Instant.EPOCH);
        return config;
    }

    private String adminSettingsVersion() {
        return Instant.EPOCH + "|" + Instant.EPOCH + "|" + Instant.EPOCH;
    }

    private SystemSettingsRequest adminSettingsRequest(int media, int videos, int featured, int reports, String version) {
        return new SystemSettingsRequest(media, 5_242_880, videos, 104_857_600, featured, reports, version);
    }

    private User adminUser(UUID id) {
        return User.createVerified(id, "member-" + id + "@example.test", "member-" + id, Instant.EPOCH);
    }

    private void adminPrepareAccount(User target, List<String> roles) {
        when(adminAccess.isAdmin(adminActor)).thenReturn(true);
        when(adminUsers.findForUpdate(target.getId())).thenReturn(Optional.of(target));
        when(adminAuthorization.getSnapshot(eq(target.getId()), any()))
                .thenReturn(new AuthorizationSnapshot(roles, 7));
    }

    private AccountRoleRequest adminRoleRequest(String role, RoleScopeType scope,
                                               Set<UUID> categories, Instant validUntil, String version) {
        return new AccountRoleRequest(role, scope, categories, validUntil, version, "  Business reason  ");
    }
}
