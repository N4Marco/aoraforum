package com.n4marco.aoraforumbackend.modules.profile.service;

import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.PasskeyCredentialRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.RoleAuthorizationService;
import com.n4marco.aoraforumbackend.modules.auth.service.UsernamePolicy;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.UpdateProfileRequest;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileRepository profiles;
    private final UserRepository users;
    private final AuthIdentityRepository identities;
    private final PasskeyCredentialRepository passkeys;
    private final RoleAuthorizationService roles;
    private final UsernamePolicy usernames;
    private final MediaService media;
    private final StringRedisTemplate redis;

    @Transactional(readOnly = true)
    public ProfileResponse get(UUID id, boolean own) {
        UserProfile profile = profiles.findById(id).orElseThrow(this::notFound);
        if (profile.getUser().getStatus() == UserStatus.DELETED) throw notFound();
        return response(profile, own);
    }

    @Transactional
    public ProfileResponse update(UUID id, UpdateProfileRequest request) {
        assertUpdateAllowed(id);
        UserProfile profile = profiles.findForUpdate(id).orElseThrow(this::notFound);
        User user = profile.getUser();
        String username = usernames.normalizeAndValidate(request.username());
        if (!username.equals(user.getUsername())) {
            Instant changedAt = profile.getUsernameChangedAt();
            if (changedAt != null && changedAt.plus(Duration.ofDays(30)).isAfter(Instant.now())) {
                throw new AuthException(HttpStatus.CONFLICT, "ERR_PROFILE_USERNAME_COOLDOWN",
                        "Bạn chỉ có thể đổi tên người dùng một lần trong 30 ngày.");
            }
            if (!username.equalsIgnoreCase(user.getUsername()) && users.existsByUsernameIgnoreCase(username)) {
                throw new AuthException(HttpStatus.CONFLICT, "ERR_PROFILE_USERNAME_TAKEN",
                        "Tên người dùng đã được sử dụng. Vui lòng chọn tên khác.");
            }
            user.changeUsername(username);
            profile.markUsernameChanged(Instant.now());
        }
        profile.update(request.displayName().trim(), request.bio() == null ? null : request.bio().trim(),
                request.dateOfBirth(), request.gender());
        profiles.flush();
        return response(profile, true);
    }

    public void assertUpdateAllowed(UUID id) {
        String key = "profile:update:" + id;
        Long count = redis.opsForValue().increment(key);
        if (Long.valueOf(1).equals(count)) redis.expire(key, Duration.ofMinutes(1));
        if (count != null && count > 10) {
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS, "ERR_PROFILE_RATE_LIMITED",
                    "Bạn cập nhật quá nhanh. Vui lòng chờ một phút rồi thử lại.");
        }
    }

    private ProfileResponse response(UserProfile profile, boolean own) {
        User user = profile.getUser();
        return ProfileResponse.from(user.getId(), user.getUsername(), profile.getDisplayName(), profile.getBio(),
                profile.getAvatar() == null ? null : media.publicUrl(profile.getAvatar().getObjectKey()),
                own ? user.getEmail() : null, own ? profile.getDateOfBirth() : null,
                own ? profile.getGender() : null, own ? profile.getUsernameChangedAt() : null,
                roles.getSnapshot(user.getId(), Instant.now()).roles(),
                own ? identities.findByUserId(user.getId()).stream().map(identity -> identity.getProvider().name()).toList() : List.of(),
                own ? passkeys.countByUserIdAndRevokedAtIsNull(user.getId()) : 0, user.getRegisteredAt());
    }

    private AuthException notFound() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_PROFILE_NOT_FOUND", "Không tìm thấy hồ sơ này.");
    }
}
