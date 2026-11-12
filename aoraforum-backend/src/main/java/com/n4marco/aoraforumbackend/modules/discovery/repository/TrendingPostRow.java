package com.n4marco.aoraforumbackend.modules.discovery.repository;

import java.time.Instant;
import java.util.UUID;

public interface TrendingPostRow {

    UUID getId();
    double getRanking();
    Instant getPublishedAt();
}
