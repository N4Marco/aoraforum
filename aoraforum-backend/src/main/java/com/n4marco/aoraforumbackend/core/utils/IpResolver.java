package com.n4marco.aoraforumbackend.core.utils;

import jakarta.servlet.http.HttpServletRequest;

public final class IpResolver {

    private IpResolver() {}

    public static String resolveClientIp(HttpServletRequest request) {
        // Forwarded headers must be normalized by a trusted proxy/container first.
        // Reading them directly here would let a direct client spoof its rate-limit identity.
        return request.getRemoteAddr();
    }
}
