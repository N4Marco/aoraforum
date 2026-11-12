package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.FeaturedPost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FeaturedPostRepository extends JpaRepository<FeaturedPost, UUID> {

    List<FeaturedPost> findByRouteKeyAndRevokedAtIsNullOrderByPositionAsc(String route);

    List<FeaturedPost> findByPostIdAndRevokedAtIsNull(UUID postId);

    List<FeaturedPost> findByRevokedAtIsNullAndPositionGreaterThanEqual(int position);

    boolean existsByPostIdAndRouteKeyAndRevokedAtIsNull(UUID postId, String routeKey);
}
