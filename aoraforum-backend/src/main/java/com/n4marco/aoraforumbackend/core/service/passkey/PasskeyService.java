package com.n4marco.aoraforumbackend.core.service.passkey;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.dto.AssetLinksResponse;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.core.service.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyOptionsResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyRegistrationStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.entity.PasskeyCredential;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthChallengeRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.PasskeyCredentialRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.AccountProvisioningService;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.UsernamePolicy;
import com.yubico.webauthn.AssertionRequest;
import com.yubico.webauthn.AssertionResult;
import com.yubico.webauthn.FinishAssertionOptions;
import com.yubico.webauthn.FinishRegistrationOptions;
import com.yubico.webauthn.RegistrationResult;
import com.yubico.webauthn.RelyingParty;
import com.yubico.webauthn.StartAssertionOptions;
import com.yubico.webauthn.StartRegistrationOptions;
import com.yubico.webauthn.data.AuthenticatorSelectionCriteria;
import com.yubico.webauthn.data.ByteArray;
import com.yubico.webauthn.data.PublicKeyCredential;
import com.yubico.webauthn.data.PublicKeyCredentialCreationOptions;
import com.yubico.webauthn.data.ResidentKeyRequirement;
import com.yubico.webauthn.data.UserIdentity;
import com.yubico.webauthn.data.UserVerificationRequirement;
import com.yubico.webauthn.exception.AssertionFailedException;
import com.yubico.webauthn.exception.RegistrationFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasskeyService {

    private final RelyingParty relyingParty;
    private final AuthChallengeRepository authChallengeRepository;
    private final PasskeyCredentialRepository passkeyCredentialRepository;
    private final UserRepository userRepository;
    private final EmailPolicy emailPolicy;
    private final UsernamePolicy usernamePolicy;
    private final AccountProvisioningService accountProvisioningService;
    private final AuthService authService;
    private final OpaqueTokenService opaqueTokenService;
    private final ApplicationProperties applicationProperties;

    public List<AssetLinksResponse> assetLinks() {
        ApplicationProperties.Passkey config = applicationProperties.passkey();
        return List.of(AssetLinksResponse.from(List.of(
                "delegate_permission/common.handle_all_urls", "delegate_permission/common.get_login_creds"),
                AssetLinksResponse.Target.from("android_app", config.androidPackageName(),
                        config.androidSha256CertFingerprints())));
    }

    @Transactional
    public PasskeyOptionsResponse startGuestRegistration(PasskeyRegistrationStartRequest request) {
        String email = emailPolicy.normalizeAndValidate(request.email());
        String username = usernamePolicy.normalizeAndValidate(request.username());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_EMAIL_ALREADY_EXISTS",
                    "Email này đã được sử dụng. Vui lòng đăng nhập để thêm passkey."
            );
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_USERNAME_ALREADY_EXISTS",
                    "Tên người dùng này đã được sử dụng. Vui lòng chọn tên khác."
            );
        }

        UUID provisionalUserId = UUID.randomUUID();
        return startRegistration(null, provisionalUserId, email, username);
    }

    @Transactional
    public PasskeyOptionsResponse startAuthenticatedRegistration(UUID userId) {
        User user = userRepository.findById(userId).orElseThrow(this::invalidPasskey);
        return startRegistration(user, user.getId(), user.getEmail(), user.getUsername());
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse completeGuestRegistration(PasskeyCompleteRequest request) {
        CompletedRegistration completed = completeRegistration(request, null, true);
        return authService.createSessionForUser(
                completed.user().getId(),
                request.installationId(),
                request.deviceName()
        );
    }

    @Transactional(noRollbackFor = AuthException.class)
    public void completeAuthenticatedRegistration(UUID userId, PasskeyCompleteRequest request) {
        completeRegistration(request, userId, false);
    }

    @Transactional
    public PasskeyOptionsResponse startAuthentication() {
        try {
            AssertionRequest assertionRequest = relyingParty.startAssertion(
                    StartAssertionOptions.builder()
                            .userVerification(UserVerificationRequirement.REQUIRED)
                            .timeout(applicationProperties.passkey().challengeExpirationMs())
                            .build()
            );
            String transactionToken = opaqueTokenService.generate();
            Instant now = Instant.now();
            AuthChallenge challenge = AuthChallenge.create(
                    opaqueTokenService.hash(transactionToken),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    AuthChallengePurpose.PASSKEY_AUTHENTICATION,
                    opaqueTokenService.hash(
                            assertionRequest.getPublicKeyCredentialRequestOptions().getChallenge().getBase64Url()
                    ),
                    assertionRequest.toJson(),
                    now.plusMillis(applicationProperties.passkey().challengeExpirationMs()),
                    now
            );
            authChallengeRepository.save(challenge);
            return PasskeyOptionsResponse.from(
                    transactionToken,
                    assertionRequest.toCredentialsGetJson()
            );
        } catch (IOException exception) {
            throw passkeyUnavailable(exception);
        }
    }

    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse completeAuthentication(PasskeyCompleteRequest request) {
        Instant now = Instant.now();
        AuthChallenge challenge = consumeChallenge(
                request.transactionToken(),
                AuthChallengePurpose.PASSKEY_AUTHENTICATION,
                now
        );
        try {
            var credential = PublicKeyCredential.parseAssertionResponseJson(request.credential());
            PasskeyCredential storedCredential = passkeyCredentialRepository
                    .findActiveByCredentialIdForUpdate(credential.getId().getBytes())
                    .orElseThrow(this::invalidPasskey);
            AssertionRequest assertionRequest = AssertionRequest.fromJson(challenge.getRequestJson());
            AssertionResult result = relyingParty.finishAssertion(
                    FinishAssertionOptions.builder()
                            .request(assertionRequest)
                            .response(credential)
                            .build()
            );
            if (!result.isSuccess() || !result.isUserVerified()) {
                throw invalidPasskey();
            }

            storedCredential.recordUse(result.getSignatureCount(), result.isBackedUp(), now);
            return authService.createSessionForUser(
                    storedCredential.getUser().getId(),
                    request.installationId(),
                    request.deviceName()
            );
        } catch (IOException | AssertionFailedException exception) {
            log.warn("Passkey authentication was rejected: {}", exception.getClass().getSimpleName());
            throw invalidPasskey();
        }
    }

    private PasskeyOptionsResponse startRegistration(
            User user,
            UUID userId,
            String email,
            String username
    ) {
        try {
            UserIdentity userIdentity = UserIdentity.builder()
                    .name(username)
                    .displayName(username)
                    .id(new ByteArray(uuidBytes(userId)))
                    .build();
            PublicKeyCredentialCreationOptions options = relyingParty.startRegistration(
                    StartRegistrationOptions.builder()
                            .user(userIdentity)
                            .authenticatorSelection(AuthenticatorSelectionCriteria.builder()
                                    .residentKey(ResidentKeyRequirement.REQUIRED)
                                    .userVerification(UserVerificationRequirement.REQUIRED)
                                    .build())
                            .timeout(applicationProperties.passkey().challengeExpirationMs())
                            .build()
            );
            String transactionToken = opaqueTokenService.generate();
            Instant now = Instant.now();
            AuthChallenge challenge = AuthChallenge.create(
                    opaqueTokenService.hash(transactionToken),
                    user,
                    userId,
                    opaqueTokenService.hash(email),
                    email,
                    username,
                    null,
                    AuthChallengePurpose.PASSKEY_REGISTRATION,
                    opaqueTokenService.hash(options.getChallenge().getBase64Url()),
                    options.toJson(),
                    now.plusMillis(applicationProperties.passkey().challengeExpirationMs()),
                    now
            );
            authChallengeRepository.save(challenge);
            return PasskeyOptionsResponse.from(transactionToken, options.toCredentialsCreateJson());
        } catch (IOException exception) {
            throw passkeyUnavailable(exception);
        }
    }

    @SuppressWarnings("deprecation")
    private CompletedRegistration completeRegistration(
            PasskeyCompleteRequest request,
            UUID expectedUserId,
            boolean guestFlow
    ) {
        Instant now = Instant.now();
        AuthChallenge challenge = consumeChallenge(
                request.transactionToken(),
                AuthChallengePurpose.PASSKEY_REGISTRATION,
                now
        );
        if (guestFlow != (challenge.getUser() == null)
                || (!guestFlow && !challenge.getUser().getId().equals(expectedUserId))) {
            throw invalidPasskey();
        }

        try {
            PublicKeyCredentialCreationOptions options = PublicKeyCredentialCreationOptions.fromJson(
                    challenge.getRequestJson()
            );
            var credential = PublicKeyCredential.parseRegistrationResponseJson(request.credential());
            RegistrationResult result = relyingParty.finishRegistration(
                    FinishRegistrationOptions.builder()
                            .request(options)
                            .response(credential)
                            .build()
            );
            if (!result.isUserVerified()) {
                throw invalidPasskey();
            }

            User user = challenge.getUser();
            if (user == null) {
                user = accountProvisioningService.createPasskeyAccount(
                        challenge.getProvisionalUserId(),
                        challenge.getDestination(),
                        challenge.getUsername(),
                        now
                );
            }
            String[] transports = result.getKeyId().getTransports()
                    .orElseGet(Collections::emptySortedSet)
                    .stream()
                    .map(transport -> transport.getId())
                    .toArray(String[]::new);
            passkeyCredentialRepository.save(PasskeyCredential.create(
                    user,
                    result.getKeyId().getId().getBytes(),
                    result.getPublicKeyCose().getBytes(),
                    options.getUser().getId().getBytes(),
                    result.getSignatureCount(),
                    result.isBackupEligible(),
                    result.isBackedUp(),
                    transports,
                    "Passkey",
                    now
            ));
            return new CompletedRegistration(user);
        } catch (IOException | RegistrationFailedException exception) {
            log.warn("Passkey registration was rejected: {}", exception.getClass().getSimpleName());
            throw invalidPasskey();
        }
    }

    private AuthChallenge consumeChallenge(
            String transactionToken,
            AuthChallengePurpose purpose,
            Instant now
    ) {
        AuthChallenge challenge = authChallengeRepository
                .findForUpdate(opaqueTokenService.hash(transactionToken), purpose)
                .orElseThrow(this::invalidPasskey);
        if (!challenge.isUsableAt(now)) {
            throw invalidPasskey();
        }
        challenge.consume(now);
        return challenge;
    }

    private byte[] uuidBytes(UUID id) {
        return ByteBuffer.allocate(16)
                .putLong(id.getMostSignificantBits())
                .putLong(id.getLeastSignificantBits())
                .array();
    }

    private AuthException invalidPasskey() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_PASSKEY",
                "Không thể xác minh passkey. Vui lòng thử lại hoặc dùng cách đăng nhập khác."
        );
    }

    private AuthException passkeyUnavailable(Exception exception) {
        log.error("Could not create passkey ceremony", exception);
        return new AuthException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "ERR_AUTH_PASSKEY_UNAVAILABLE",
                "Passkey đang tạm thời không khả dụng. Vui lòng thử lại sau."
        );
    }

    private record CompletedRegistration(User user) {}
}
