package com.n4marco.aoraforumbackend.modules.profile.service;

import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProfileAvatarService {
    private final ProfileService profiles;
    private final ProfileRepository repository;
    private final MediaService media;

    @Transactional
    public MediaUploadResponse start(UUID userId, String mime) {
        profiles.assertUpdateAllowed(userId);
        return media.startImage(userId, mime, "avatars", 5 * 1024 * 1024);
    }

    @Transactional
    public ProfileResponse finalizeUpload(UUID userId, UUID intentId) throws IOException {
        UserProfile profile = lockedProfile(userId);
        MediaAsset next = media.finalizeImage(userId, intentId, "avatars");
        replace(profile, next);
        return profiles.get(userId, true);
    }

    @Transactional
    public ProfileResponse remove(UUID userId) {
        profiles.assertUpdateAllowed(userId);
        replace(lockedProfile(userId), null);
        return profiles.get(userId, true);
    }

    private void replace(UserProfile profile, MediaAsset next) {
        MediaAsset previous = profile.getAvatar();
        profile.changeAvatar(next);
        if (previous != null) media.deleteAfterCommit(previous);
    }

    private UserProfile lockedProfile(UUID userId) {
        return repository.findForUpdate(userId).orElseThrow(() -> new AuthException(
                HttpStatus.NOT_FOUND, "ERR_PROFILE_NOT_FOUND", "Không tìm thấy hồ sơ này."));
    }
}
