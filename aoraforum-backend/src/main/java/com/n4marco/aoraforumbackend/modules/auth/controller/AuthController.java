package com.n4marco.aoraforumbackend.modules.auth.controller;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.core.services.passkey.PasskeyService;
import com.n4marco.aoraforumbackend.core.utils.IpResolver;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthCapabilitiesResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.ChangePasswordRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.ChallengeTokenRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.LoginRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthCompleteResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthLinkRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthStartResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyOptionsResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasskeyRegistrationStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RefreshTokenRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.OAuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.PasswordService;
import com.n4marco.aoraforumbackend.modules.auth.service.RegistrationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.Locale;

@Tag(name = "Xác thực", description = "Đăng ký, đăng nhập và bảo vệ tài khoản")
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final RegistrationService registrationService;
    private final PasswordService passwordService;
    private final OAuthService oauthService;
    private final PasskeyService passkeyService;
    private final ApplicationProperties applicationProperties;

    @Operation(summary = "Các phương thức đăng nhập đang khả dụng")
    @GetMapping("/capabilities")
    public AuthCapabilitiesResponse capabilities() {
        ApplicationProperties.OAuthProvider google = applicationProperties.oauth().google();
        ApplicationProperties.OAuthProvider apple = applicationProperties.oauth().apple();
        return new AuthCapabilitiesResponse(
                google.enabled() && StringUtils.hasText(google.clientId()),
                apple.enabled()
                        && StringUtils.hasText(apple.clientId())
                        && StringUtils.hasText(apple.clientSecret())
                        && StringUtils.hasText(apple.callbackUri()),
                applicationProperties.passkey().enabled()
                        && !applicationProperties.passkey()
                            .androidSha256CertFingerprints().isEmpty()
        );
    }

    @Operation(summary = "Đăng ký bằng email và gửi mã xác minh")
    @PostMapping("/register/start")
    public OtpChallengeResponse startRegistration(
            @Valid @RequestBody RegistrationStartRequest request,
            HttpServletRequest httpRequest
    ) {
        return registrationService.start(request, IpResolver.resolveClientIp(httpRequest));
    }

    @Operation(summary = "Hoàn tất đăng ký bằng mã xác minh")
    @PostMapping("/register/complete")
    public AuthSessionResponse completeRegistration(
            @Valid @RequestBody RegistrationCompleteRequest request
    ) {
        return registrationService.complete(request);
    }

    @Operation(summary = "Gửi lại mã xác minh đăng ký")
    @PostMapping("/register/resend")
    public OtpChallengeResponse resendRegistrationOtp(
            @Valid @RequestBody ChallengeTokenRequest request,
            HttpServletRequest httpRequest
    ) {
        return registrationService.resend(request, IpResolver.resolveClientIp(httpRequest));
    }

    @Operation(summary = "Đăng nhập bằng email và mật khẩu")
    @PostMapping("/login")
    public AuthSessionResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        return authService.login(request, IpResolver.resolveClientIp(httpRequest));
    }

    @Operation(summary = "Cấp lại access token và xoay refresh token")
    @PostMapping("/refresh")
    public AuthSessionResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @Operation(summary = "Đăng xuất phiên hiện tại")
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequest request) {
        authService.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Đăng xuất trên tất cả thiết bị")
    @PostMapping("/logout-all")
    public ResponseEntity<Void> logoutAll(@AuthenticationPrincipal AuthPrincipal principal) {
        authService.logoutAll(principal.userId());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Gửi mã đặt lại mật khẩu")
    @PostMapping("/password/forgot")
    public OtpChallengeResponse forgotPassword(
            @Valid @RequestBody PasswordResetStartRequest request,
            HttpServletRequest httpRequest
    ) {
        return passwordService.startReset(request, IpResolver.resolveClientIp(httpRequest));
    }

    @Operation(summary = "Đặt lại mật khẩu bằng mã xác minh")
    @PostMapping("/password/reset")
    public ResponseEntity<Void> resetPassword(
            @Valid @RequestBody PasswordResetCompleteRequest request
    ) {
        passwordService.completeReset(request);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Đổi hoặc tạo mật khẩu cho tài khoản hiện tại")
    @PostMapping("/password/change")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        passwordService.changePassword(principal.userId(), request);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Bắt đầu đăng nhập OAuth")
    @PostMapping("/oauth/{provider}/start")
    public OAuthStartResponse startOAuth(
            @PathVariable String provider,
            @Valid @RequestBody OAuthStartRequest request
    ) {
        return oauthService.start(parseOAuthProvider(provider), request);
    }

    @Operation(summary = "Hoàn tất đăng nhập OAuth")
    @PostMapping("/oauth/{provider}/complete")
    public OAuthCompleteResponse completeOAuth(
            @PathVariable String provider,
            @Valid @RequestBody OAuthCompleteRequest request
    ) {
        return oauthService.complete(parseOAuthProvider(provider), request);
    }

    @Operation(summary = "Liên kết OAuth sau khi xác nhận mật khẩu")
    @PostMapping("/oauth/{provider}/link")
    public OAuthCompleteResponse linkOAuth(
            @PathVariable String provider,
            @Valid @RequestBody OAuthLinkRequest request,
            HttpServletRequest httpRequest
    ) {
        return oauthService.link(
                parseOAuthProvider(provider),
                request,
                IpResolver.resolveClientIp(httpRequest)
        );
    }

    @Operation(summary = "Bắt đầu liên kết OAuth với tài khoản hiện tại")
    @PostMapping("/oauth/{provider}/manage/start")
    public OAuthStartResponse startManagedOAuth(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable String provider,
            @Valid @RequestBody OAuthStartRequest request
    ) {
        return oauthService.startLink(
                principal.userId(),
                parseOAuthProvider(provider),
                request
        );
    }

    @Operation(summary = "Hoàn tất liên kết OAuth với tài khoản hiện tại")
    @PostMapping("/oauth/{provider}/manage/complete")
    public ResponseEntity<Void> completeManagedOAuth(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable String provider,
            @Valid @RequestBody OAuthCompleteRequest request
    ) {
        oauthService.completeLink(
                principal.userId(),
                parseOAuthProvider(provider),
                request
        );
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Nhận callback HTTPS từ Google")
    @GetMapping("/oauth/google/callback")
    public ResponseEntity<Void> googleOAuthCallback(
            @RequestParam String state,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String error
    ) {
        String redirectUri = oauthService.buildCallbackRedirect(
                AuthProvider.GOOGLE,
                state,
                code,
                error
        );
        return ResponseEntity.status(HttpStatus.SEE_OTHER)
                .location(URI.create(redirectUri))
                .build();
    }

    @Operation(summary = "Nhận callback HTTPS từ Apple")
    @PostMapping(
            value = "/oauth/apple/callback",
            consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE
    )
    public ResponseEntity<Void> appleOAuthCallback(
            @RequestParam String state,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String error
    ) {
        String redirectUri = oauthService.buildCallbackRedirect(
                AuthProvider.APPLE,
                state,
                code,
                error
        );
        return ResponseEntity.status(HttpStatus.SEE_OTHER)
                .location(URI.create(redirectUri))
                .build();
    }

    @Operation(summary = "Bắt đầu tạo tài khoản bằng passkey")
    @PostMapping("/passkeys/register/start")
    public PasskeyOptionsResponse startPasskeyRegistration(
            @Valid @RequestBody PasskeyRegistrationStartRequest request
    ) {
        return passkeyService.startGuestRegistration(request);
    }

    @Operation(summary = "Hoàn tất tạo tài khoản bằng passkey")
    @PostMapping("/passkeys/register/complete")
    public AuthSessionResponse completePasskeyRegistration(
            @Valid @RequestBody PasskeyCompleteRequest request
    ) {
        return passkeyService.completeGuestRegistration(request);
    }

    @Operation(summary = "Bắt đầu đăng nhập bằng passkey")
    @PostMapping("/passkeys/authenticate/start")
    public PasskeyOptionsResponse startPasskeyAuthentication() {
        return passkeyService.startAuthentication();
    }

    @Operation(summary = "Hoàn tất đăng nhập bằng passkey")
    @PostMapping("/passkeys/authenticate/complete")
    public AuthSessionResponse completePasskeyAuthentication(
            @Valid @RequestBody PasskeyCompleteRequest request
    ) {
        return passkeyService.completeAuthentication(request);
    }

    @Operation(summary = "Bắt đầu thêm passkey vào tài khoản hiện tại")
    @PostMapping("/passkeys/manage/register/start")
    public PasskeyOptionsResponse startManagedPasskeyRegistration(
            @AuthenticationPrincipal AuthPrincipal principal
    ) {
        return passkeyService.startAuthenticatedRegistration(principal.userId());
    }

    @Operation(summary = "Hoàn tất thêm passkey vào tài khoản hiện tại")
    @PostMapping("/passkeys/manage/register/complete")
    public ResponseEntity<Void> completeManagedPasskeyRegistration(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody PasskeyCompleteRequest request
    ) {
        passkeyService.completeAuthenticatedRegistration(principal.userId(), request);
        return ResponseEntity.noContent().build();
    }

    private AuthProvider parseOAuthProvider(String rawProvider) {
        try {
            AuthProvider provider = AuthProvider.valueOf(rawProvider.toUpperCase(Locale.ROOT));
            if (provider == AuthProvider.LOCAL) {
                throw invalidOAuthProvider();
            }
            return provider;
        } catch (IllegalArgumentException exception) {
            throw invalidOAuthProvider();
        }
    }

    private AuthException invalidOAuthProvider() {
        return new AuthException(
                HttpStatus.BAD_REQUEST,
                "ERR_AUTH_OAUTH_PROVIDER_UNSUPPORTED",
                "Phương thức đăng nhập này chưa được hỗ trợ."
        );
    }
}
