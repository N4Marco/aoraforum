package com.n4marco.aoraforumbackend.integration.media.dto;

public record ValidatedVideo(
        long size,
        String checksum,
        String eTag
) {}
