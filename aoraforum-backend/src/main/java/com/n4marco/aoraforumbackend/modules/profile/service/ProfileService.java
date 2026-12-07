package com.n4marco.aoraforumbackend.modules.profile.service;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.service.RoleAuthorizationService;
import com.n4marco.aoraforumbackend.modules.auth.service.UsernameService;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileSummaryResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.PublicProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.UpdateProfileRequest;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProfileService {
    private final ProfileRepository profiles;
    private final MediaAssetRepository assets;
    private final R2StorageService storage;
    private final RoleAuthorizationService roles;
    private final UsernameService usernames;

    @Transactional
    public void create(User user) {
        profiles.save(UserProfile.create(user));
    }

    public ProfileResponse get(UUID id) {
        return response(require(id));
    }

    public PublicProfileResponse publicProfile(UUID id) {
        UserProfile profile = require(id);
        User user = profile.getUser();
        if (user.getStatus() == UserStatus.DELETED || user.getStatus() == UserStatus.PENDING_DELETION) {
            throw notFound();
        }
        return new PublicProfileResponse(id, user.getUsername(), profile.getDisplayName(), profile.getBio(),
                avatarUrl(profile), roles.getSnapshot(id, Instant.now()).roles(), user.getRegisteredAt());
    }

    @Transactional
    public ProfileResponse update(UUID id, UpdateProfileRequest request) {
        usernames.change(id, request.username());
        UserProfile profile = locked(id);
        profile.update(request.displayName().strip(), request.bio() == null ? null : request.bio().strip(),
                request.dateOfBirth(), request.gender());
        profiles.flush();
        return response(profile);
    }

    @Transactional
    public ProfileResponse replaceAvatar(UUID id, String key, String mime, long size) {
        UserProfile profile = locked(id);
        profile.changeAvatar(assets.save(MediaAsset.create(id, key, mime, size)));
        profiles.flush();
        return response(profile);
    }

    @Transactional
    public ProfileResponse removeAvatar(UUID id) {
        UserProfile profile = locked(id);
        profile.changeAvatar(null);
        return response(profile);
    }

    public Map<UUID, ProfileSummaryResponse> summaries(Collection<UUID> ids) {
        return profiles.findAllByUserIdIn(ids).stream().collect(Collectors.toMap(UserProfile::getUserId,
                profile -> new ProfileSummaryResponse(profile.getUserId(), profile.getDisplayName(), avatarUrl(profile))));
    }

    private UserProfile require(UUID id) {
        return profiles.findByUserId(id).orElseThrow(this::notFound);
    }

    private UserProfile locked(UUID id) {
        return profiles.findForUpdate(id).orElseThrow(this::notFound);
    }

    private ProfileResponse response(UserProfile profile) {
        User user = profile.getUser();
        return new ProfileResponse(user.getId(), user.getUsername(), profile.getDisplayName(), profile.getBio(),
                avatarUrl(profile), user.getEmail(), profile.getDateOfBirth(), profile.getGender(),
                roles.getSnapshot(user.getId(), Instant.now()).roles(), user.getRegisteredAt());
    }

    private String avatarUrl(UserProfile profile) {
        return profile.getAvatar() == null ? null : storage.url(profile.getAvatar().getObjectKey());
    }

    private AuthException notFound() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_PROFILE_NOT_FOUND", "Không tìm thấy hồ sơ này.");
    }
}
