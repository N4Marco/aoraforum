package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserReputation;
import com.n4marco.aoraforumbackend.modules.profile.repository.UserReputationRepository;
import com.n4marco.aoraforumbackend.modules.reputation.entity.LevelPolicy;
import com.n4marco.aoraforumbackend.modules.reputation.repository.LevelPolicyRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostAccessService {

    private final UserRepository users;
    private final RoleAssignmentRepository roles;
    private final AccountRestrictionRepository restrictions;
    private final UserReputationRepository reputations;
    private final LevelPolicyRepository levels;
    private final CategoryRepository categories;

    public void assertPosting(UUID actor, UUID categoryId) {
        if (users.findById(actor).filter(user -> user.getStatus() == UserStatus.ACTIVE).isEmpty()) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_ACCOUNT", "Tài khoản không thể đăng bài.");
        }

        if (restrictions.preventsPosting(actor, ancestors(categoryId), Instant.now())) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_MUTED",
                    "Tài khoản đang bị hạn chế đăng bài trong chuyên mục này.");
        }
    }

    public LevelPolicy level(UUID actor) {
        String code = reputations.findById(actor).map(UserReputation::getLevelCode).orElse("LV1");
        return levels.findById(code).orElseThrow();
    }

    public boolean isAdmin(UUID actor) {
        return actor != null && roles.findActiveAssignments(actor, Instant.now()).stream()
                .anyMatch(role -> role.getRole().getCode().equals("ADMIN"));
    }

    public boolean canReview(UUID actor, UUID categoryId) {
        if (actor == null) {
            return false;
        }

        Set<UUID> ancestors = ancestors(categoryId);
        for (RoleAssignment assignment : roles.findActiveAssignments(actor, Instant.now())) {
            String role = assignment.getRole().getCode();
            if (role.equals("ADMIN")) {
                return true;
            }

            if (!role.equals("MODERATOR")) {
                continue;
            }

            boolean global = assignment.getScopeType() == RoleScopeType.GLOBAL;
            boolean inCategory = assignment.getScopeType() == RoleScopeType.CATEGORY
                    && ancestors.contains(assignment.getScopeCategoryId());
            if (global || inCategory) {
                return true;
            }
        }

        return false;
    }

    public void assertReviewer(UUID actor, UUID categoryId) {
        if (!canReview(actor, categoryId)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_SCOPE",
                    "Bạn không có quyền duyệt nội dung trong phạm vi này.");
        }
    }

    public Set<UUID> reviewCategories(UUID actor) {
        Set<UUID> allowed = new HashSet<>();
        for (CategoryEntity category : categories.findAll()) {
            if (canReview(actor, category.getId())) {
                allowed.add(category.getId());
            }
        }

        return allowed;
    }

    private Set<UUID> ancestors(UUID categoryId) {
        Set<UUID> result = new HashSet<>();
        CategoryEntity category = categories.findById(categoryId).orElse(null);
        while (category != null && result.add(category.getId())) {
            category = category.getParent();
        }

        if (result.isEmpty()) {
            result.add(categoryId);
        }

        return result;
    }
}
