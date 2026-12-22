package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.integration.mail.service.EmailSender;
import com.n4marco.aoraforumbackend.integration.mail.enums.OtpMailPurpose;
import com.n4marco.aoraforumbackend.integration.mail.service.OtpMailService;
import com.n4marco.aoraforumbackend.modules.auth.service.otp.OtpChallengeService;
import com.n4marco.aoraforumbackend.modules.auth.service.otp.OtpRateLimiter;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.AccountDeletionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthChallengeRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.PasskeyCredentialRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserDeviceRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountLifecycleService {
    private static final String DELETE = "DELETE_ACCOUNT";
    private static final String RESTORE = "RESTORE_ACCOUNT";
    private final UserRepository users;
    private final RoleAssignmentRepository roles;
    private final ProfileRepository profiles;
    private final AuthIdentityRepository identities;
    private final PasskeyCredentialRepository passkeys;
    private final AuthChallengeRepository challengeRepository;
    private final UserDeviceRepository devices;
    private final MediaService media;
    private final OtpChallengeService challenges;
    private final OtpRateLimiter limiter;
    private final OtpMailService mail;
    private final EmailSender sender;
    private final EmailPolicy emails;
    private final ApplicationProperties properties;
    private final AuthService auth;

    @Transactional
    public OtpChallengeResponse startDeletion(UUID userId, String ip) {
        assertCanDelete(userId);
        User user = users.findById(userId).orElseThrow(this::invalid);
        limiter.recordSend(user.getEmail(), ip);
        return issue(user, user.getEmail(), DELETE, OtpMailPurpose.DELETE_ACCOUNT);
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AccountDeletionResponse delete(UUID userId, String transactionToken, String otp) {
        assertCanDelete(userId);
        AuthChallenge challenge = verify(transactionToken, otp, DELETE);
        if (!challenge.getUser().getId().equals(userId)) throw invalid();
        User user = users.findForUpdate(userId).orElseThrow(this::invalid);
        if (user.getStatus() != UserStatus.ACTIVE) throw invalid();
        Instant now = Instant.now();
        user.requestDeletion(now);
        auth.logoutAll(userId);
        String deadline = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
                .withZone(ZoneId.of("Asia/Ho_Chi_Minh")).format(now.plus(Duration.ofDays(30)));
        sender.send(new EmailMessage(List.of(user.getEmail()), "Yêu cầu xóa tài khoản Aora Forum",
                "Tài khoản sẽ được vô danh hóa sau " + deadline + ". Bạn có thể khôi phục bằng email trong vòng 30 ngày.", null));
        return new AccountDeletionResponse(user.getEmail(), now.plus(Duration.ofDays(30)));
    }

    @Transactional
    public OtpChallengeResponse startRestore(String email, String ip) {
        String normalized = emails.normalizeAndValidate(email);
        limiter.recordSend(normalized, ip);
        User user = users.findByEmailIgnoreCase(normalized)
                .filter(u -> u.getStatus() == UserStatus.PENDING_DELETION
                        && u.getPendingDeletionAt().plus(Duration.ofDays(30)).isAfter(Instant.now()))
                .orElse(null);
        return issue(user, normalized, RESTORE, OtpMailPurpose.RESTORE_ACCOUNT);
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse restore(String token, String otp, String installationId) {
        AuthChallenge challenge = verify(token, otp, RESTORE);
        User user = users.findForUpdate(challenge.getUser().getId()).orElseThrow(this::invalid);
        if (user.getStatus() != UserStatus.PENDING_DELETION
                || !user.getPendingDeletionAt().plus(Duration.ofDays(30)).isAfter(Instant.now())) throw invalid();
        user.restore();
        return auth.createSessionForUser(user.getId(), installationId, "Android");
    }

    private OtpChallengeResponse issue(User user, String email, String action, OtpMailPurpose purpose) {
        var issued = challenges.create(user, email, action, null, AuthChallengePurpose.REAUTHENTICATE, Instant.now());
        Duration ttl = Duration.ofMillis(properties.auth().otpExpirationMs());
        if (user != null) mail.sendOtp(email, issued.otp(), purpose, ttl.toMinutes());
        return OtpChallengeResponse.from(issued.transactionToken(), issued.expiresAt(), "Nếu tài khoản phù hợp, mã xác minh đã được gửi tới email.");
    }

    private AuthChallenge verify(String token, String otp, String action) {
        AuthChallenge challenge = challenges.verify(token, otp, AuthChallengePurpose.REAUTHENTICATE, Instant.now());
        if (challenge.getUser() == null || !action.equals(challenge.getUsername())) throw invalid();
        return challenge;
    }

    @Scheduled(fixedDelay = 3600000)
    @Transactional
    public void anonymizeExpiredAccounts() {
        Instant now = Instant.now();
        for (User user : users.findExpiredDeletions(now.minus(Duration.ofDays(30)), PageRequest.of(0, 50))) {
            profiles.findForUpdate(user.getId()).ifPresent(profile -> {
                if (profile.getAvatar() != null) media.deleteAfterCommit(profile.getAvatar());
                profile.anonymize();
            });
            identities.deleteByUserId(user.getId());
            passkeys.deleteByUserId(user.getId());
            challengeRepository.deleteIdentifyingChallenges(user.getId(), user.getEmail());
            devices.findByUserId(user.getId()).forEach(device -> device.anonymize());
            user.anonymize(now);
        }
    }

    private void assertCanDelete(UUID userId) {
        boolean staff = roles.findActiveAssignments(userId, Instant.now()).stream()
                .anyMatch(assignment -> {
                    String role = assignment.getRole().getCode();
                    return role.equals("ADMIN") || role.equals("MODERATOR");
                });
        if (staff) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_ACCOUNT_DELETE_FORBIDDEN",
                    "Admin và quản trị viên không thể tự xóa tài khoản.");
        }
    }

    private AuthException invalid() {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_AUTH_INVALID_OTP", "Mã xác minh không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới.");
    }
}
