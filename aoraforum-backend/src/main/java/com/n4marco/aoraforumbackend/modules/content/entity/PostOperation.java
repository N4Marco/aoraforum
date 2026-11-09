package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "post_operations")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PostOperation {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "post_id", nullable = false)
    private UUID postId;

    @Column(nullable = false)
    private String action;

    @Column(name = "payload_hash", nullable = false)
    private String payloadHash;

    public static PostOperation create(UUID id, UUID user, UUID post, String action, String hash) {
        PostOperation operation = new PostOperation();
        operation.id = id;
        operation.userId = user;
        operation.postId = post;
        operation.action = action;
        operation.payloadHash = hash;
        return operation;
    }

}
