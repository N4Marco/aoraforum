package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.integration.mail.enums.OtpMailPurpose;
import com.n4marco.aoraforumbackend.integration.mail.service.OtpMailService;
import com.n4marco.aoraforumbackend.core.service.otp.OtpChallengeService;
import com.n4marco.aoraforumbackend.core.service.otp.OtpRateLimiter;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.ChallengeTokenRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class RegistrationService {

    private final UserRepository userRepository;
    private final EmailPolicy emailPolicy;
    private final PasswordPolicy passwordPolicy;
    private final UsernamePolicy usernamePolicy;
    private final PasswordEncoder passwordEncoder;
    private final OtpRateLimiter otpRateLimiter;
    private final OtpChallengeService otpChallengeService;
    private final OtpMailService otpMailService;
    private final AccountProvisioningService accountProvisioningService;
    private final AuthService authService;
    private final ApplicationProperties applicationProperties;

    @Transactional
    public OtpChallengeResponse start(RegistrationStartRequest request, String clientIp) {
        String email = emailPolicy.normalizeAndValidate(request.email());
        String username = usernamePolicy.normalizeAndValidate(request.username());
        passwordPolicy.validate(request.password());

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

        otpRateLimiter.recordSend(email, clientIp);
        Instant now = Instant.now();
        OtpChallengeService.IssuedOtp issuedOtp = otpChallengeService.create(
                null,
                email,
                username,
                passwordEncoder.encode(request.password()),
                AuthChallengePurpose.VERIFY_EMAIL,
                now
        );
        long validMinutes = Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toMinutes();
        otpMailService.sendOtp(email, issuedOtp.otp(), OtpMailPurpose.VERIFY_EMAIL, validMinutes);

        return OtpChallengeResponse.from(
                issuedOtp.transactionToken(),
                Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toSeconds(),
                "Mã xác minh đã được gửi đến email của bạn."
        );
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse complete(RegistrationCompleteRequest request) {
        Instant now = Instant.now();
        AuthChallenge challenge = otpChallengeService.verify(
                request.transactionToken(),
                request.otp(),
                AuthChallengePurpose.VERIFY_EMAIL,
                now
        );
        User user = accountProvisioningService.createPasswordAccount(
                challenge.getDestination(),
                challenge.getUsername(),
                challenge.getPasswordHash(),
                now
        );
        return authService.createSessionForUser(
                user.getId(),
                request.installationId(),
                request.deviceName()
        );
    }

    @Transactional(noRollbackFor = AuthException.class)
    public OtpChallengeResponse resend(ChallengeTokenRequest request, String clientIp) {
        Instant now = Instant.now();
        AuthChallenge current = otpChallengeService.requireUsable(
                request.transactionToken(),
                AuthChallengePurpose.VERIFY_EMAIL,
                now
        );
        otpRateLimiter.recordSend(current.getDestination(), clientIp);
        OtpChallengeService.IssuedOtp issuedOtp = otpChallengeService.create(
                null,
                current.getDestination(),
                current.getUsername(),
                current.getPasswordHash(),
                AuthChallengePurpose.VERIFY_EMAIL,
                now
        );
        long validMinutes = Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toMinutes();
        otpMailService.sendOtp(
                current.getDestination(),
                issuedOtp.otp(),
                OtpMailPurpose.VERIFY_EMAIL,
                validMinutes
        );
        return OtpChallengeResponse.from(
                issuedOtp.transactionToken(),
                Duration.ofMillis(applicationProperties.auth().otpExpirationMs()).toSeconds(),
                "Mã xác minh mới đã được gửi đến email của bạn."
        );
    }
}
