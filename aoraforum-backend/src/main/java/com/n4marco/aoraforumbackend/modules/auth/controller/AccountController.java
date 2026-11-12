package com.n4marco.aoraforumbackend.modules.auth.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.core.utils.IpResolver;
import com.n4marco.aoraforumbackend.modules.auth.dto.AccountSessionsResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.AccountDeletionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OtpChallengeResponse;
import com.n4marco.aoraforumbackend.modules.auth.service.AccountLifecycleService;
import com.n4marco.aoraforumbackend.modules.auth.service.AccountSecurityService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth/account")
@RequiredArgsConstructor
public class AccountController {
    private final AccountLifecycleService service;
    private final AccountSecurityService security;

    @Operation(summary = "Liệt kê các phiên đăng nhập còn hiệu lực")
    @GetMapping("/sessions")
    public AccountSessionsResponse sessions(@AuthenticationPrincipal AuthPrincipal principal) {
        return security.sessions(principal);
    }

    @Operation(summary = "Thu hồi phiên đăng nhập trên một thiết bị")
    @DeleteMapping("/sessions/{id}")
    public void revoke(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable UUID id) {
        security.revoke(principal.userId(), id);
    }

    @Operation(summary = "Gửi mã xác nhận yêu cầu xóa tài khoản")
    @PostMapping("/delete/start")
    public OtpChallengeResponse startDelete(@AuthenticationPrincipal AuthPrincipal principal, HttpServletRequest request) {
        return service.startDeletion(principal.userId(), IpResolver.resolveClientIp(request));
    }

    @Operation(summary = "Xác nhận yêu cầu xóa tài khoản")
    @PostMapping("/delete/complete")
    public AccountDeletionResponse delete(@AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody Confirm request) {
        return service.delete(principal.userId(), request.transactionToken(), request.otp());
    }

    @Operation(summary = "Gửi mã khôi phục tài khoản đang chờ xóa")
    @PostMapping("/restore/start")
    public OtpChallengeResponse startRestore(@Valid @RequestBody RestoreStart request, HttpServletRequest http) {
        return service.startRestore(request.email(), IpResolver.resolveClientIp(http));
    }

    @Operation(summary = "Khôi phục tài khoản bằng mã xác minh")
    @PostMapping("/restore/complete")
    public AuthSessionResponse restore(@Valid @RequestBody Confirm request) {
        return service.restore(request.transactionToken(), request.otp(), request.installationId());
    }

    public record RestoreStart(@NotBlank @Email @Size(max = 320) String email) {}
    public record Confirm(@NotBlank @Size(max = 256) String transactionToken,
                          @NotBlank @Pattern(regexp = "[0-9]{6}") String otp,
                          @Size(max = 255) String installationId) {}
}
