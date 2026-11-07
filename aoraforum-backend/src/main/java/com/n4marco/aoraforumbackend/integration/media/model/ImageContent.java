package com.n4marco.aoraforumbackend.integration.media.model;

public record ImageContent(byte[] bytes, String declaredMime, String eTag, int maximumBytes) {}
