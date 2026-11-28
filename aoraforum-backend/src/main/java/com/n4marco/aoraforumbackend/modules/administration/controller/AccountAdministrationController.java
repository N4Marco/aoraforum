package com.n4marco.aoraforumbackend.modules.administration.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountPageResponse;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountResponse;
import com.n4marco.aoraforumbackend.modules.administration.dto.AccountRoleRequest;
import com.n4marco.aoraforumbackend.modules.administration.service.AccountAdministrationService;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/accounts")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AccountAdministrationController {

    private final AccountAdministrationService service;

    // Liệt kê tài khoản.
    @GetMapping
    public AccountPageResponse list(@AuthenticationPrincipal AuthPrincipal actor,
                                    @RequestParam(defaultValue = "") String search,
                                    @RequestParam(defaultValue = "") String role,
                                    @RequestParam(required = false) UserStatus status,
                                    @RequestParam(defaultValue = "0") int page) {
        return service.list(actor.userId(), search, role, status, page);
    }

    // Xem quyền hiện tại.
    @GetMapping("/{id}")
    public AccountResponse detail(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return service.detail(actor.userId(), id);
    }

    // Cấp hoặc thu hồi quyền QTV.
    @PutMapping("/{id}/roles")
    public AccountResponse changeRoles(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                       @Valid @RequestBody AccountRoleRequest request) {
        return service.changeRoles(actor.userId(), id, request);
    }
}
