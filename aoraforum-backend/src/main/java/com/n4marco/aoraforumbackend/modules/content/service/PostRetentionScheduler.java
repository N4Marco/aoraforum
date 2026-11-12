package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostRetentionScheduler {

    private final PostRepository posts;
    private final PostPurgeWorker worker;

    @Scheduled(fixedDelay = 3600000)
    public void purgeExpired() {
        for (Post post : posts.expired(Instant.now().minus(Duration.ofDays(30)), PageRequest.of(0, 50))) {
            try {
                worker.purge(post.getId());
            } catch (RuntimeException failure) {
                log.warn("Chưa purge được bài viết {}, sẽ thử lại", post.getId());
            }
        }
    }
}
