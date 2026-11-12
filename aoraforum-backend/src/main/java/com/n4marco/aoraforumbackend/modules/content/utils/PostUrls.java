package com.n4marco.aoraforumbackend.modules.content.utils;

import java.net.URI;
import java.util.Locale;
import java.util.Set;

public final class PostUrls {

    private PostUrls() {
    }

    public static boolean isHttp(String value) {
        if (value == null || value.length() > 2048) {
            return false;
        }

        try {
            URI uri = URI.create(value);
            return ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    public static String youtubeId(String value) {
        if (!isHttp(value)) {
            return null;
        }

        URI uri = URI.create(value);
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        String path = uri.getPath();
        if (Set.of("youtu.be", "www.youtu.be").contains(host)) {
            return path.matches("/[A-Za-z0-9_-]{11}/?") ? path.substring(1, 12) : null;
        }

        if (!Set.of("youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com").contains(host)) {
            return null;
        }

        if (path.matches("/(embed|shorts|live)/[A-Za-z0-9_-]{11}/?")) {
            return path.split("/")[2];
        }

        if (!path.matches("/watch/?") || uri.getQuery() == null) {
            return null;
        }

        for (String parameter : uri.getQuery().split("&")) {
            String[] parts = parameter.split("=", 2);
            if (parts.length == 2 && parts[0].equals("v")) {
                return parts[1].matches("[A-Za-z0-9_-]{11}") ? parts[1] : null;
            }
        }

        return null;
    }
}
