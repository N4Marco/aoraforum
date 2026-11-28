package com.n4marco.aoraforumbackend.modules.auth.service.otp;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthChallengeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class OtpChallengeService {

    private static final int OTP_BOUND = 1_000_000;

    private final AuthChallengeRepository authChallengeRepository;
    private final OpaqueTokenService opaqueTokenService;
    private final ApplicationProperties applicationProperties;
    private final SecureRandom secureRandom = new SecureRandom();

    // Tạo OTP và token giao dịch.
    public IssuedOtp create(
            User user,
            String email,
            String username,
            String passwordHash,
            AuthChallengePurpose purpose,
            Instant now
    ) {
        String transactionToken = opaqueTokenService.generate();
        String otp = String.format("%06d", secureRandom.nextInt(OTP_BOUND));
        String destinationHash = opaqueTokenService.hash(email);
        authChallengeRepository.consumeOpenChallenges(purpose, destinationHash, now);
        AuthChallenge challenge = AuthChallenge.create(
                opaqueTokenService.hash(transactionToken),
                user,
                user == null ? null : user.getId(),
                destinationHash,
                email,
                username,
                passwordHash,
                purpose,
                hashOtp(transactionToken, otp),
                now.plusMillis(applicationProperties.auth().otpExpirationMs()),
                now
        );
        authChallengeRepository.save(challenge);
        return new IssuedOtp(transactionToken, otp, challenge.getExpiresAt());
    }

    // Kiểm OTP và đánh dấu đã dùng.
    public AuthChallenge verify(String transactionToken, String otp, AuthChallengePurpose purpose, Instant now) {
        AuthChallenge challenge = requireUsable(transactionToken, purpose, now);

        if (challenge.getAttempts() >= applicationProperties.auth().maxOtpAttempts()) {
            throw invalidOtp();
        }

        boolean matches = MessageDigest.isEqual(
                challenge.getSecretHash().getBytes(StandardCharsets.UTF_8),
                hashOtp(transactionToken, otp).getBytes(StandardCharsets.UTF_8)
        );
        if (!matches) {
            challenge.recordFailedAttempt();
            if (challenge.getAttempts() >= applicationProperties.auth().maxOtpAttempts()) {
                challenge.consume(now);
            }
            throw invalidOtp();
        }

        challenge.consume(now);
        return challenge;
    }

    // Tìm challenge còn hiệu lực.
    public AuthChallenge requireUsable(
            String transactionToken,
            AuthChallengePurpose purpose,
            Instant now
    ) {
        AuthChallenge challenge = authChallengeRepository
                .findForUpdate(opaqueTokenService.hash(transactionToken), purpose)
                .orElseThrow(this::invalidOtp);
        if (!challenge.isUsableAt(now)) {
            throw invalidOtp();
        }
        return challenge;
    }

    // Băm OTP theo challenge.
    private String hashOtp(String transactionToken, String otp) {
        return opaqueTokenService.hash(
                applicationProperties.auth().otpPepper() + "\u0000" + transactionToken + "\u0000" + otp
        );
    }

    // Trả lỗi OTP.
    private AuthException invalidOtp() {
        return new AuthException(
                HttpStatus.BAD_REQUEST,
                "ERR_AUTH_INVALID_OTP",
                "Mã xác minh không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới."
        );
    }

    public record IssuedOtp(String transactionToken, String otp, Instant expiresAt) {}
}
