package com.n4marco.aoraforumbackend.core.filters;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

import org.springframework.boot.ansi.AnsiColor;
import org.springframework.boot.ansi.AnsiOutput;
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

        long startTime = System.nanoTime();

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startTime);
            String method = request.getMethod();
            AnsiColor methodColor = switch (method) {
                case "GET" -> AnsiColor.CYAN;
                case "POST" -> AnsiColor.GREEN;
                case "PUT", "PATCH" -> AnsiColor.YELLOW;
                case "DELETE" -> AnsiColor.RED;
                default -> AnsiColor.MAGENTA;
            };
            // Ngưỡng quy ước: nhanh < 200 ms, trung bình < 1000 ms, chậm >= 1000 ms.
            AnsiColor durationColor = durationMs < 200 ? AnsiColor.GREEN
                    : durationMs < 1000 ? AnsiColor.YELLOW : AnsiColor.RED;
            String coloredMethod = AnsiOutput.toString(methodColor, method);
            String coloredDuration = AnsiOutput.toString(durationColor, durationMs, "ms");
            int status = response.getStatus();
            String uri = request.getRequestURI();
            String query = request.getQueryString();
            if (query != null) {
                uri += "?" + query;
            }

            if (status >= 500) {
                log.error("[HTTP]: {} {} {} | {}", coloredMethod, status, coloredDuration, uri);
            } else if (status >= 400) {
                log.warn("[HTTP]: {} {} {} | {}", coloredMethod, status, coloredDuration, uri);
            } else {
                log.info("[HTTP]: {} {} {} | {}", coloredMethod, status, coloredDuration, uri);
            }
        }
    }
}
