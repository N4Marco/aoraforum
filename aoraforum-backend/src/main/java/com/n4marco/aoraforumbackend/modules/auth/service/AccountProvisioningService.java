package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.NotificationPreference;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationPreferenceRepository;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import com.n4marco.aoraforumbackend.modules.profile.entity.UserReputation;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.profile.repository.UserReputationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountProvisioningService {

    private final UserRepository userRepository;
    private final AuthIdentityRepository authIdentityRepository;
    private final ProfileRepository profiles;
    private final UserReputationRepository reputations;
    private final NotificationPreferenceRepository notifications;

    @Transactional
    public User createPasswordAccount(
            String normalizedEmail,
            String username,
            String passwordHash,
            Instant now
    ) {
        assertAvailable(normalizedEmail, username);
        User user = createCoreAccount(UUID.randomUUID(), normalizedEmail, username, now);
        authIdentityRepository.save(AuthIdentity.local(user, normalizedEmail, passwordHash, now));
        return user;
    }

    @Transactional
    public User createOAuthAccount(
            String normalizedEmail,
            String suggestedUsername,
            AuthProvider provider,
            String providerSubject,
            Instant now
    ) {
        String username = uniqueUsername(suggestedUsername, normalizedEmail);
        User user = createCoreAccount(UUID.randomUUID(), normalizedEmail, username, now);
        authIdentityRepository.save(AuthIdentity.oauth(user, provider, providerSubject, now));
        return user;
    }

    @Transactional
    public User createPasskeyAccount(
            UUID userId,
            String normalizedEmail,
            String username,
            Instant now
    ) {
        assertAvailable(normalizedEmail, username);
        return createCoreAccount(userId, normalizedEmail, username, now);
    }

    private User createCoreAccount(UUID id, String email, String username, Instant now) {
        User user = userRepository.saveAndFlush(User.createVerified(id, email, username, now));
        profiles.save(UserProfile.create(user));
        reputations.save(UserReputation.create(user.getId()));
        notifications.save(NotificationPreference.create(user.getId()));
        return user;
    }

    private void assertAvailable(String email, String username) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_EMAIL_ALREADY_EXISTS",
                    "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác."
            );
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_USERNAME_ALREADY_EXISTS",
                    "Tên người dùng này đã được sử dụng. Vui lòng chọn tên khác."
            );
        }
    }

    private String uniqueUsername(String suggestedUsername, String email) {
        String source = suggestedUsername == null || suggestedUsername.isBlank()
                ? email.substring(0, email.indexOf('@'))
                : suggestedUsername;
        String normalized = Normalizer.normalize(source, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9_]", "_")
                .replaceAll("_+", "_")
                .replaceAll("^_+|_+$", "");
        if (normalized.length() < 3) {
            normalized = "aora_user";
        }
        if (normalized.length() > 41) {
            normalized = normalized.substring(0, 41);
        }

        String candidate = normalized;
        while (userRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = normalized + "_" + UUID.randomUUID().toString().substring(0, 8);
        }
        return candidate;
    }
}
