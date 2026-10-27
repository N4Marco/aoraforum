package com.n4marco.aoraforumbackend.core.security;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthSession;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthSessionRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.AuthorizationSnapshot;
import com.n4marco.aoraforumbackend.modules.auth.service.RoleAuthorizationService;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenProvider jwtTokenProvider;
    private final AuthSessionRepository authSessionRepository;
    private final RoleAuthorizationService roleAuthorizationService;

    /**
     * Đọc Bearer token một lần cho mỗi request và thiết lập SecurityContext nếu token còn hợp lệ.
     * Request không có hoặc có token sai vẫn đi tiếp để Spring Security trả 401 tại đúng endpoint.
     */
    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String token = extractBearerToken(request);

        if (StringUtils.hasText(token) && SecurityContextHolder.getContext().getAuthentication() == null) {
            authenticate(token);
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Không chỉ tin JWT: phương thức này còn đối chiếu session, trạng thái tài khoản và phiên bản
     * quyền hiện hành trước khi tạo Authentication cho request.
     */
    private void authenticate(String token) {
        try {
            AccessTokenClaims tokenClaims = jwtTokenProvider.parseAccessToken(token);
            Optional<AuthSession> optionalSession = authSessionRepository
                    .findWithUserById(tokenClaims.sessionId());
            if (optionalSession.isEmpty()) {
                return;
            }

            AuthSession session = optionalSession.get();
            User user = session.getUser();
            Instant now = Instant.now();
            if (!isSessionUsable(session, user, tokenClaims, now)) {
                return;
            }

            AuthorizationSnapshot authorization = roleAuthorizationService.getSnapshot(user.getId(), now);
            if (authorization.permissionVersion() != tokenClaims.permissionVersion()) {
                return;
            }

            List<SimpleGrantedAuthority> authorities = authorization.roles().stream()
                    .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                    .toList();
            AuthPrincipal principal = new AuthPrincipal(
                    user.getId(),
                    user.getEmail(),
                    user.getUsername(),
                    session.getId()
            );
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(principal, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JwtException | IllegalArgumentException exception) {
            log.debug("Access token was rejected: {}", exception.getClass().getSimpleName());
        }
    }

    /**
     * Session dùng được khi còn ACTIVE, chưa hết cả hai loại hạn và thuộc đúng user trong JWT.
     */
    private boolean isSessionUsable(
            AuthSession session,
            User user,
            AccessTokenClaims tokenClaims,
            Instant now
    ) {
        return session.getStatus() == AuthSessionStatus.ACTIVE
                && user.getStatus() == UserStatus.ACTIVE
                && user.getId().equals(tokenClaims.userId())
                && now.isBefore(session.getIdleExpiresAt())
                && now.isBefore(session.getAbsoluteExpiresAt());
    }

    private String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith(BEARER_PREFIX)) {
            return header.substring(BEARER_PREFIX.length()).trim();
        }
        return null;
    }
}
