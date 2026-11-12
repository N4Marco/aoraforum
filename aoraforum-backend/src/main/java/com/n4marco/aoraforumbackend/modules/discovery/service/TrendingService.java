package com.n4marco.aoraforumbackend.modules.discovery.service;

import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.modules.discovery.dto.TrendingPageResponse;
import com.n4marco.aoraforumbackend.modules.discovery.repository.TrendingPostRepository;
import com.n4marco.aoraforumbackend.modules.discovery.repository.TrendingPostRow;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TrendingService {

    private final TrendingPostRepository posts;
    private final SystemConfigRepository configs;

    public TrendingPageResponse list(String sort, UUID category, List<UUID> tags, String search, Instant from, String cursor) {
        Instant asOf = Instant.now();
        double score = Double.MAX_VALUE;
        Instant before = Instant.parse("9999-12-31T23:59:59Z");
        UUID beforeId = UUID.fromString("ffffffff-ffff-ffff-ffff-ffffffffffff");
        if (cursor != null && !cursor.isBlank()) {
            try {
                String[] values = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8).split("[|]");
                if (values.length != 5 || !values[0].equals(sort)) {
                    throw new IllegalArgumentException();
                }
                asOf = Instant.parse(values[1]);
                score = Double.parseDouble(values[2]);
                before = Instant.parse(values[3]);
                beforeId = UUID.fromString(values[4]);
                if (!Double.isFinite(score) || score < 0 || asOf.isAfter(Instant.now())) {
                    throw new IllegalArgumentException();
                }
            } catch (RuntimeException failure) {
                throw new IllegalArgumentException("Cursor Trending không hợp lệ.");
            }
        }
        Map<String, Object> config = configs.findById("feed.trending").orElseThrow().getValue();
        Number threshold = (Number) configs.findById("reputation.vote_thresholds").orElseThrow().getValue().get("post");
        boolean filtered = tags != null && !tags.isEmpty();
        List<TrendingPostRow> found = posts.ranked(asOf, asOf.minus(Duration.ofHours(sort.equals("trending24h") ? 24 : 168)),
                from, category, filtered, filtered ? tags : List.of(new UUID(0, 0)), search,
                threshold.longValue(), number(config, "minimumAgreement"), number(config, "upvoteWeight"),
                number(config, "downvoteWeight"), number(config, "commentWeight"), number(config, "ageOffsetHours"),
                number(config, "decay"), score, before, beforeId, PageRequest.of(0, 16));
        List<TrendingPostRow> page = found.stream().limit(15).toList();
        String next = null;
        if (found.size() > 15) {
            TrendingPostRow last = page.get(page.size() - 1);
            String value = sort + "|" + asOf + "|" + last.getRanking() + "|" + last.getPublishedAt() + "|" + last.getId();
            next = Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
        }
        return new TrendingPageResponse(page.stream().map(TrendingPostRow::getId).toList(), next);
    }

    private double number(Map<String, Object> values, String key) {
        double value = ((Number) values.get(key)).doubleValue();
        if (!Double.isFinite(value) || value < 0 || (key.equals("ageOffsetHours") && value == 0)) {
            throw new IllegalStateException("Cấu hình Trending không hợp lệ: " + key);
        }
        return value;
    }
}
