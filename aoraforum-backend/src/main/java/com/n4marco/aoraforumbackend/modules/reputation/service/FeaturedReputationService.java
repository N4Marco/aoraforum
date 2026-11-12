package com.n4marco.aoraforumbackend.modules.reputation.service;

import com.n4marco.aoraforumbackend.modules.profile.entity.UserReputation;
import com.n4marco.aoraforumbackend.modules.profile.repository.UserReputationRepository;
import com.n4marco.aoraforumbackend.modules.reputation.entity.LevelPolicy;
import com.n4marco.aoraforumbackend.modules.reputation.entity.ReputationEntry;
import com.n4marco.aoraforumbackend.modules.reputation.repository.LevelPolicyRepository;
import com.n4marco.aoraforumbackend.modules.reputation.repository.ReputationEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeaturedReputationService {

    private final UserReputationRepository reputations;
    private final ReputationEntryRepository entries;
    private final LevelPolicyRepository policies;

    @Transactional
    public void change(UUID user, UUID post, boolean featured, String key) {
        if (user == null || entries.existsByIdempotencyKey(key)) {
            return;
        }

        UserReputation reputation = reputations.findById(user).orElseThrow();
        long delta = featured ? 100 : -100;
        long points = reputation.getTotalPoints() + delta;
        String level = policies.findAll().stream()
                .filter(policy -> policy.getMinimumPoints() <= Math.max(0, points))
                .max(Comparator.comparingLong(LevelPolicy::getMinimumPoints))
                .orElseThrow()
                .getLevel();

        reputation.updatePoints(points, level);
        entries.save(ReputationEntry.featured(user, post, delta, key));
    }
}
