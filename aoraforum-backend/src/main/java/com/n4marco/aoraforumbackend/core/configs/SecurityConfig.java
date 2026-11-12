package com.n4marco.aoraforumbackend.core.configs;

import com.n4marco.aoraforumbackend.core.security.JwtAuthFilter;
import com.n4marco.aoraforumbackend.core.security.RestAccessDeniedHandler;
import com.n4marco.aoraforumbackend.core.security.RestAuthenticationEntryPoint;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.service.AccountBanFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final AccountRestrictionRepository restrictions;
    private final ObjectMapper objectMapper;
    private final ApplicationProperties appProperties;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;
    private final RestAccessDeniedHandler restAccessDeniedHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(restAuthenticationEntryPoint)
                        .accessDeniedHandler(restAccessDeniedHandler))
                // Khai báo quản lý session dạng stateless
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Tài liệu API công khai
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/api/v1/swagger-ui/**",
                                "/api/v1/swagger-ui.html",
                                "/api/v1/v3/api-docs/**",
                                "/actuator/health",
                                "/.well-known/assetlinks.json"
                        ).permitAll()
                        // Các endpoint này tự xác thực credential hoặc challenge trong request body.
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/auth/login",
                                "/api/v1/auth/account/restore/start",
                                "/api/v1/auth/account/restore/complete",
                                "/api/v1/auth/refresh",
                                "/api/v1/auth/logout",
                                "/api/v1/auth/register/start",
                                "/api/v1/auth/register/complete",
                                "/api/v1/auth/register/resend",
                                "/api/v1/auth/password/forgot",
                                "/api/v1/auth/password/reset",
                                "/api/v1/auth/oauth/*/start",
                                "/api/v1/auth/oauth/*/complete",
                                "/api/v1/auth/oauth/*/link",
                                "/api/v1/auth/passkeys/register/start",
                                "/api/v1/auth/passkeys/register/complete",
                                "/api/v1/auth/passkeys/authenticate/start",
                                "/api/v1/auth/passkeys/authenticate/complete"
                        ).permitAll()
                        .requestMatchers("/api/v1/views/**").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/posts/mine",
                                "/api/v1/posts/review-queue",
                                "/api/v1/posts/media/**"
                        ).authenticated()
                        // Endpoint GET công khai
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/categories",
                                "/api/v1/tags",
                                "/api/v1/tag-groups",
                                "/api/v1/posts",
                                "/api/v1/posts/*",
                                "/api/v1/posts/*/revisions",
                                "/api/v1/posts/*/revisions/*",
                                "/api/v1/characters/**",
                                "/api/v1/weapons/**",
                                "/api/v1/echoes/**",
                                "/api/v1/sonatas/**",
                                "/api/v1/items/**",
                                "/api/v1/codes/**",
                                "/api/v1/search/**",
                                "/api/v1/banners/**",
                                "/api/v1/game-versions/**",
                                "/api/v1/profiles/public/*"
                        ).permitAll()
                        // Quyền quản trị lấy lại từ role assignment hiện hành.
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        // Tất cả request còn lại cũng yêu cầu xác thực
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(new AccountBanFilter(restrictions, objectMapper), JwtAuthFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(appProperties.cors().allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Revalidate-Secret"));
        config.addExposedHeader("X-Total-Count");
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
