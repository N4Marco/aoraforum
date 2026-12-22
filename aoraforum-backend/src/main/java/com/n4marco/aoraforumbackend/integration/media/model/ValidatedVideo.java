package com.n4marco.aoraforumbackend.integration.media.model;

public record ValidatedVideo(
        long size,
        String checksum,
        String eTag
) {}
