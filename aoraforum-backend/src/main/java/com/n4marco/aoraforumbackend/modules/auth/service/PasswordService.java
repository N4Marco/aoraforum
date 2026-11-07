package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.integration.mail.enums.OtpMailPurpose;
import com.n4marco.aoraforumbackend.integration.mail.service.OtpMailService;
import com.n4marco.aoraforumbackend.core.service.otp.OtpChallengeService;
import com.n4marco.aoraforumbackend.core.service.otp.OtpRateLimiter;
import com.n4marco.aoraforumbackend.modules.auth.dto.ChangePasswordRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PasswordService {

    private static final int BCRYPT_MAX_PASSWORD_BYTES = 72;

    private final UserRepository userRepository;
    private final EmailPolicy emailPolicy;
    private final AuthIdentityRepository authIdentityRepository;
    private final OtpRateLimiter otpRateLimiter;
    private final OtpChallengeService otpChallengeService;
    private final OtpMailService otpMailService;
    private final PasswordPolicy passwordPolicy;
    private final PasswordEncoder passwordEncoder;
    private final PasswordChangeRateLimiter passwordChangeRateLimiter;
    private final AuthService authService;
    private final ApplicationProperties applicationProperties;

    @Transactional
    public OtpChallengeResponse startReset(PasswordResetStartRequest request, String clientIp) {
        String email = emailPolicy.normalizeAndValidate(request.email());
        otpRateLimiter.recordSend(email, clientIp);
        Optional<User> user = userRepository.findByEmailIgnoreCase(email)
                .filter(account -> authIdentityRepository.existsByUserIdAndProvider(
                        account.getId(),
                        AuthProvider.LOCAL
                ));
        Instant now = Instant.now();
        OtpChallengeService.IssuedOtp issuedOtp = otpChallengeService.create(
                user.orElse(null),
                email,
                null,
                null,
                AuthChallengePurpose.RESET_PASSWORD,
                now
        );
        if (user.isPresent()) {
            long validMinutes = Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toMinutes();
            otpMailService.sendOtp(email, issuedOtp.otp(), OtpMailPurpose.RESET_PASSWORD, validMinutes);
        }

        return OtpChallengeResponse.from(
                issuedOtp.transactionToken(),
                Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toSeconds(),
                "Nếu email phù hợp với một tài khoản, mã xác minh đã được gửi."
        );
    }

    @Transactional(noRollbackFor = AuthException.class)
    public void completeReset(PasswordResetCompleteRequest request) {
        passwordPolicy.validate(request.newPassword());
        Instant now = Instant.now();
        AuthChallenge challenge = otpChallengeService.verify(
                request.transactionToken(),
                request.otp(),
                AuthChallengePurpose.RESET_PASSWORD,
                now
        );
        User user = challenge.getUser();
        if (user == null) {
            throw invalidOtp();
        }
        AuthIdentity identity = authIdentityRepository
                .findByUserIdAndProvider(user.getId(), AuthProvider.LOCAL)
                .orElseThrow(this::invalidOtp);
        identity.changePassword(passwordEncoder.encode(request.newPassword()), now);
        authService.revokeSessionsAfterCredentialChange(user.getId(), now);
    }

    @Transactional(noRollbackFor = AuthException.class)
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        passwordPolicy.validate(request.newPassword());
        String key = userId.toString();
        passwordChangeRateLimiter.assertAllowed(key);
        Instant now = Instant.now();
        Optional<AuthIdentity> optionalIdentity = authIdentityRepository
                .findByUserIdAndProvider(userId, AuthProvider.LOCAL);

        if (optionalIdentity.isPresent()) {
            String currentPassword = request.currentPassword();
            if (currentPassword == null
                    || currentPassword.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_PASSWORD_BYTES
                    || !passwordEncoder.matches(currentPassword, optionalIdentity.get().getPasswordHash())) {
                passwordChangeRateLimiter.recordFailure(key);
                throw new AuthException(
                        HttpStatus.UNAUTHORIZED,
                        "ERR_AUTH_CURRENT_PASSWORD_INCORRECT",
                        "Mật khẩu hiện tại không chính xác."
                );
            }
            optionalIdentity.get().changePassword(passwordEncoder.encode(request.newPassword()), now);
        } else {
            User user = userRepository.findById(userId).orElseThrow(this::invalidCredentials);
            authIdentityRepository.save(AuthIdentity.local(
                    user,
                    user.getEmail(),
                    passwordEncoder.encode(request.newPassword()),
                    now
            ));
        }

        passwordChangeRateLimiter.clear(key);
        authService.revokeSessionsAfterCredentialChange(userId, now);
    }

    private AuthException invalidOtp() {
        return new AuthException(
                HttpStatus.BAD_REQUEST,
                "ERR_AUTH_INVALID_OTP",
                "Mã xác minh không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới."
        );
    }

    private AuthException invalidCredentials() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_CREDENTIALS",
                "Không thể xác thực tài khoản. Vui lòng đăng nhập lại."
        );
    }
}
