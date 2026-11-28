package com.n4marco.aoraforumbackend.integration.media.repository;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface MediaAssetRepository extends JpaRepository<MediaAsset, UUID> {}
