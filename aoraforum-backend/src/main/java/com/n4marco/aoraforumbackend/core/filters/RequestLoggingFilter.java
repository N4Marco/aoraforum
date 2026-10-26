package com.n4marco.aoraforumbackend.core.filters;

import java.io.IOException;

import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@Profile({"local", "dev"})
public class RequestLoggingFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws IOException, ServletException {

        long startTime = System.currentTimeMillis();

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - startTime;
            String method = request.getMethod();
            int status = response.getStatus();
            String uri = request.getRequestURI();

            if (status >= 500) {
                log.error("[HTTP]: {} {} {} | {}", method, status, durationMs, uri);
            } else if (status >= 400) {
                log.warn("[HTTP]: {} {} {} | {}", method, status, durationMs, uri);
            } else {
                log.info("[HTTP]: {} {} {} | {}", method, status, durationMs, uri);
            }
        }
    }
}
