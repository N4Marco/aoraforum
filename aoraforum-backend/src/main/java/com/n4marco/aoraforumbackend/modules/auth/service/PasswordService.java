package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.integration.mail.enums.OtpMailPurpose;
import com.n4marco.aoraforumbackend.integration.mail.service.OtpMailService;
import com.n4marco.aoraforumbackend.modules.auth.service.otp.OtpChallengeService;
import com.n4marco.aoraforumbackend.modules.auth.service.otp.OtpRateLimiter;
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

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PasswordService {

    private final UserRepository userRepository;
    private final EmailPolicy emailPolicy;
    private final AuthIdentityRepository authIdentityRepository;
    private final OtpRateLimiter otpRateLimiter;
    private final OtpChallengeService otpChallengeService;
    private final OtpMailService otpMailService;
    private final PasswordPolicy passwordPolicy;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final ApplicationProperties applicationProperties;

    // Gửi OTP đặt lại mật khẩu.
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
                issuedOtp.expiresAt(),
                "Nếu email phù hợp với một tài khoản, mã xác minh đã được gửi."
        );
    }

    // Xác minh OTP và đổi mật khẩu.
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

    // Trả lỗi OTP.
    private AuthException invalidOtp() {
        return new AuthException(
                HttpStatus.BAD_REQUEST,
                "ERR_AUTH_INVALID_OTP",
                "Mã xác minh không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới."
        );
    }

}
