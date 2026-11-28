package com.n4marco.aoraforumbackend.modules.auth.controller;

import com.n4marco.aoraforumbackend.core.util.IpResolver;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.ChallengeTokenRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.LoginRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.PasswordResetStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RefreshTokenRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.RegistrationStartRequest;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthService;
import com.n4marco.aoraforumbackend.modules.auth.service.PasswordService;
import com.n4marco.aoraforumbackend.modules.auth.service.RegistrationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final RegistrationService registration;
    private final AuthService auth;
    private final PasswordService passwords;

    // Gửi OTP đăng ký.
    @PostMapping("/register/start")
    public OtpChallengeResponse startRegistration(@Valid @RequestBody RegistrationStartRequest request,
                                                 HttpServletRequest http) {
        return registration.start(request, IpResolver.resolveClientIp(http));
    }

    // Tạo tài khoản sau xác minh.
    @PostMapping("/register/complete")
    public AuthSessionResponse completeRegistration(@Valid @RequestBody RegistrationCompleteRequest request) {
        return registration.complete(request);
    }

    // Gửi lại OTP.
    @PostMapping("/register/resend")
    public OtpChallengeResponse resendRegistrationOtp(@Valid @RequestBody ChallengeTokenRequest request,
                                                     HttpServletRequest http) {
        return registration.resend(request, IpResolver.resolveClientIp(http));
    }

    // Đăng nhập bằng email.
    @PostMapping("/login")
    public AuthSessionResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return auth.login(request, IpResolver.resolveClientIp(http));
    }

    // Làm mới phiên.
    @PostMapping("/refresh")
    public AuthSessionResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return auth.refresh(request.refreshToken());
    }

    // Đăng xuất phiên hiện tại.
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshTokenRequest request) {
        auth.logout(request.refreshToken());
    }

    // Gửi OTP đặt lại mật khẩu.
    @PostMapping("/password/forgot")
    public OtpChallengeResponse forgotPassword(@Valid @RequestBody PasswordResetStartRequest request,
                                             HttpServletRequest http) {
        return passwords.startReset(request, IpResolver.resolveClientIp(http));
    }

    // Đặt lại mật khẩu.
    @PostMapping("/password/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody PasswordResetCompleteRequest request) {
        passwords.completeReset(request);
    }
}
