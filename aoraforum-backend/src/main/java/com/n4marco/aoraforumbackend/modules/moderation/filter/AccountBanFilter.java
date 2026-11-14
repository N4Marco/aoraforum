package com.n4marco.aoraforumbackend.modules.moderation.filter;

import com.n4marco.aoraforumbackend.core.dto.ApiErrorResponse;
import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Instant;

@RequiredArgsConstructor
public class AccountBanFilter extends OncePerRequestFilter {

    private final AccountRestrictionRepository restrictions;
    private final ObjectMapper mapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean admin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        String path = request.getRequestURI();
        boolean allowed = request.getMethod().equals("GET") || request.getMethod().equals("OPTIONS")
                || path.startsWith("/api/v1/auth/logout") || path.equals("/api/v1/auth/refresh")
                || path.startsWith("/api/v1/notifications/")
                || path.equals("/api/v1/moderation/appeals") || path.startsWith("/api/v1/moderation/media/");
        if (!allowed && !admin && authentication != null && authentication.getPrincipal() instanceof AuthPrincipal actor
                && restrictions.banned(actor.userId(), Instant.now())) {
            response.setStatus(403);
            response.setCharacterEncoding("UTF-8");
            response.setContentType("application/json");
            mapper.writeValue(response.getOutputStream(), ApiErrorResponse.from(HttpStatus.FORBIDDEN,
                    "ERR_ACCOUNT_RESTRICTED", "Tài khoản đang bị khóa. Bạn vẫn có thể xem quyết định và gửi khiếu nại.", Instant.now()));
            return;
        }
        chain.doFilter(request, response);
    }
}
