package com.n4marco.aoraforumbackend.modules.administration.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountPageResponse;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountResponse;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountRoleRequest;
import com.n4marco.aoraforumbackend.modules.administration.dto.RoleAssignmentResponse;
import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.RoleAuthorizationService;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AccountAdministrationService {

    private final UserRepository users;
    private final RoleRepository roles;
    private final RoleAssignmentRepository assignments;
    private final RoleAuthorizationService authorization;
    private final PostAccessService access;
    private final ProfileRepository profiles;
    private final CategoryRepository categories;
    private final MediaService media;
    private final AuthService auth;
    private final AuditLogRepository audits;
    private final AccountRestrictionRepository restrictions;

    public AccountPageResponse list(UUID actor, String search, String role, UserStatus status, int page) {
        assertAdmin(actor);
        if (page < 0 || search.length() > 320 || !List.of("", "USER", "MODERATOR").contains(role)) {
            throw invalid("Bộ lọc tài khoản không hợp lệ.");
        }
        String query = search.trim().toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_");
        var found = users.searchAccounts(query.isEmpty() ? "" : "%" + query + "%", role, status,
                Instant.now(), PageRequest.of(page, 10));
        return new AccountPageResponse(found.getContent().stream().map(user -> response(actor, user)).toList(),
                found.hasNext());
    }

    public AccountResponse detail(UUID actor, UUID id) {
        assertAdmin(actor);
        return response(actor, requireUser(id));
    }

    @Transactional
    public AccountResponse changeRoles(UUID actor, UUID id, AccountRoleRequest request) {
        assertAdmin(actor);
        if (!List.of("USER", "MODERATOR").contains(request.role())) {
            throw invalid("Chỉ được cấp quyền Quản trị viên hoặc chuyển về Thành viên.");
        }
        User target = users.findForUpdate(id).orElseThrow(() -> missing());
        AccountResponse before = response(actor, target);
        if (!before.canChangeRoles()) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_ROLE_TARGET", before.blockedReason());
        }
        if (!before.permissionVersion().equals(request.permissionVersion())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_ROLE_VERSION", "Quyền đã thay đổi. Hãy tải lại tài khoản.");
        }
        Instant now = Instant.now();
        boolean categoryScope = request.role().equals("MODERATOR") && request.scope() == RoleScopeType.CATEGORY;
        if ((!categoryScope && (request.scope() != RoleScopeType.GLOBAL || !request.categoryIds().isEmpty()))
                || (categoryScope && (request.categoryIds().isEmpty()
                    || categories.findAllById(request.categoryIds()).size() != request.categoryIds().size()))) {
            throw invalid("Chọn phạm vi hợp lệ và ít nhất một chuyên mục khi cấp quyền theo chuyên mục.");
        }
        if (request.validUntil() != null && (!request.validUntil().isAfter(now) || request.role().equals("USER"))) {
            throw invalid("Thời hạn quyền phải ở tương lai và chỉ áp dụng cho QTV.");
        }
        assignments.findByUserIdAndRevokedAtIsNull(id).forEach(assignment -> assignment.revoke(now));
        assignments.flush();
        if (!request.role().equals("USER")) {
            var role = roles.findByCode(request.role()).orElseThrow(() -> invalid("Role không tồn tại."));
            User administrator = requireUser(actor);
            if (categoryScope) {
                for (UUID categoryId : request.categoryIds()) {
                    assignments.save(RoleAssignment.create(target, role, administrator, RoleScopeType.CATEGORY,
                            categoryId, request.validUntil(), now));
                }
            } else {
                assignments.save(RoleAssignment.create(target, role, administrator, RoleScopeType.GLOBAL,
                        null, request.validUntil(), now));
            }
        }
        assignments.flush();
        auth.revokeSessionsAfterPermissionChange(id);
        AccountResponse after = response(actor, target);
        audits.save(AuditLog.create(actor, "role:change", "USER", id,
                Map.of("assignments", before.assignments(), "permissionVersion", before.permissionVersion()),
                Map.of("assignments", after.assignments(), "permissionVersion", after.permissionVersion(),
                        "reason", request.reason().trim())));
        return after;
    }

    private AccountResponse response(UUID actor, User user) {
        Instant now = Instant.now();
        var profile = profiles.findById(user.getId()).orElse(null);
        var snapshot = authorization.getSnapshot(user.getId(), now);
        String blockedReason = null;
        if (Objects.equals(actor, user.getId())) {
            blockedReason = "Không thể tự thay đổi quyền của chính mình.";
        } else if (snapshot.roles().contains("ADMIN")) {
            blockedReason = "Không thể thay đổi quyền của Admin khác.";
        } else if (user.getStatus() == UserStatus.DELETED || user.getStatus() == UserStatus.PENDING_DELETION) {
            blockedReason = "Không thể thay đổi quyền của tài khoản đã xóa hoặc đang chờ xóa.";
        }
        List<RoleAssignmentResponse> active = assignments.findActiveAssignments(user.getId(), now).stream()
                .map(assignment -> new RoleAssignmentResponse(assignment.getId(), assignment.getRole().getCode(),
                        assignment.getScopeType(), assignment.getScopeCategoryId(),
                        assignment.getScopeCategoryId() == null ? null : categories.findById(assignment.getScopeCategoryId())
                                .map(category -> category.getName()).orElse("Chuyên mục không còn tồn tại"),
                        assignment.getValidFrom(), assignment.getValidUntil(), assignment.getAssignedBy().getUsername()))
                .toList();
        UserStatus status = user.getStatus() == UserStatus.ACTIVE && restrictions.banned(user.getId(), now)
                ? UserStatus.BANNED : user.getStatus();
        return new AccountResponse(user.getId(), user.getUsername(), profile == null ? user.getUsername() : profile.getDisplayName(),
                user.getEmail(), profile == null || profile.getAvatar() == null ? null : media.publicUrl(profile.getAvatar().getObjectKey()),
                status, user.getRegisteredAt(), snapshot.roles(), Long.toString(snapshot.permissionVersion()),
                active, blockedReason == null, blockedReason);
    }

    private void assertAdmin(UUID actor) {
        if (!access.isAdmin(actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_ADMIN_REQUIRED", "Chỉ Admin được quản lý quyền hệ thống.");
        }
    }

    private User requireUser(UUID id) {
        return users.findById(id).orElseThrow(() -> missing());
    }

    private AuthException missing() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_ACCOUNT_NOT_FOUND", "Tài khoản không tồn tại.");
    }

    private AuthException invalid(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_ROLE_VALIDATION", message);
    }
}
