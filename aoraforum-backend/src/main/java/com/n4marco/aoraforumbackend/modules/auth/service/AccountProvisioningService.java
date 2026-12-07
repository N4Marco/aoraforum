package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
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
    private final ProfileService profiles;

    // Tạo tài khoản và identity.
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

    // Lưu tài khoản đã xác minh.
    private User createCoreAccount(UUID id, String email, String username, Instant now) {
        User user = userRepository.saveAndFlush(User.createVerified(id, email, username, now));
        profiles.create(user);
        return user;
    }

    // Kiểm email và username khả dụng.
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

}
