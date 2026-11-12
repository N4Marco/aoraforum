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
import com.n4marco.aoraforumbackend.modules.profile.dto.PublicProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.UpdateProfileRequest;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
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

    @Transactional(readOnly = true)
    public ProfileResponse get(UUID id) {
        UserProfile profile = profiles.findById(id).orElseThrow(this::notFound);
        if (profile.getUser().getStatus() == UserStatus.DELETED) throw notFound();
        return response(profile);
    }

    @Transactional(readOnly = true)
    public PublicProfileResponse publicProfile(UUID id) {
        UserProfile profile = profiles.findById(id).orElseThrow(this::notFound);
        User user = profile.getUser();
        if (user.getStatus() == UserStatus.DELETED) {
            throw notFound();
        }
        return new PublicProfileResponse(user.getId(), user.getUsername(), profile.getDisplayName(),
                profile.getBio(), profile.getAvatar() == null ? null : media.publicUrl(profile.getAvatar().getObjectKey()),
                roles.getSnapshot(id, Instant.now()).roles(), user.getRegisteredAt());
    }

    @Transactional
    public ProfileResponse update(UUID id, UpdateProfileRequest request) {
        UserProfile profile = profiles.findForUpdate(id).orElseThrow(this::notFound);
        User user = profile.getUser();
        String username = usernames.normalizeAndValidate(request.username());
        if (!username.equals(user.getUsername())) {
            if (!username.equalsIgnoreCase(user.getUsername()) && users.existsByUsernameIgnoreCase(username)) {
                throw new AuthException(HttpStatus.CONFLICT, "ERR_PROFILE_USERNAME_TAKEN",
                        "Tên người dùng đã được sử dụng. Vui lòng chọn tên khác.");
            }
            user.changeUsername(username);
        }
        profile.update(request.displayName().trim(), request.bio() == null ? null : request.bio().trim(),
                request.dateOfBirth(), request.gender());
        profiles.flush();
        return response(profile);
    }

    private ProfileResponse response(UserProfile profile) {
        User user = profile.getUser();
        return ProfileResponse.from(user.getId(), user.getUsername(), profile.getDisplayName(), profile.getBio(),
                profile.getAvatar() == null ? null : media.publicUrl(profile.getAvatar().getObjectKey()),
                user.getEmail(), profile.getDateOfBirth(), profile.getGender(),
                roles.getSnapshot(user.getId(), Instant.now()).roles(),
                identities.findByUserId(user.getId()).stream().map(identity -> identity.getProvider().name()).toList(),
                passkeys.countByUserIdAndRevokedAtIsNull(user.getId()), user.getRegisteredAt());
    }

    private AuthException notFound() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_PROFILE_NOT_FOUND", "Không tìm thấy hồ sơ này.");
    }
}
