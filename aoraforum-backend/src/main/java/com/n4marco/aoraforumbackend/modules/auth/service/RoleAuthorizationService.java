package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class RoleAuthorizationService {

    private static final String IMPLICIT_USER_MARKER = "IMPLICIT:USER";

    private final RoleAssignmentRepository roleAssignmentRepository;

    /**
     * Lấy các role assignment còn hiệu lực tại thời điểm yêu cầu và tạo fingerprint quyền.
     * Fingerprint được đưa vào claim permissionVersion để JWT cũ tự mất hiệu lực khi quyền thay đổi.
     */
    @Transactional(readOnly = true)
    public AuthorizationSnapshot getSnapshot(UUID userId, Instant at) {
        List<RoleAssignment> assignments = roleAssignmentRepository.findActiveAssignments(userId, at).stream()
                .sorted(Comparator.comparing(RoleAssignment::getId))
                .toList();

        List<String> roles = Stream.concat(
                        Stream.of("USER"),
                        assignments.stream().map(assignment -> assignment.getRole().getCode())
                )
                .distinct()
                .sorted()
                .toList();

        String assignedRoleFingerprint = assignments.stream()
                .map(this::toCanonicalValue)
                .reduce((left, right) -> left + "\n" + right)
                .orElse("");
        String canonicalAssignments = assignedRoleFingerprint.isEmpty()
                ? IMPLICIT_USER_MARKER
                : IMPLICIT_USER_MARKER + "\n" + assignedRoleFingerprint;

        return new AuthorizationSnapshot(roles, fingerprint(canonicalAssignments));
    }

    private String toCanonicalValue(RoleAssignment assignment) {
        return String.join(
                "|",
                assignment.getId().toString(),
                assignment.getRole().getCode(),
                assignment.getScopeType().name(),
                nullableValue(assignment.getScopeCategoryId()),
                assignment.getValidFrom().toString(),
                nullableValue(assignment.getValidUntil())
        );
    }

    private String nullableValue(Object value) {
        return value == null ? "" : value.toString();
    }

    private long fingerprint(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return ByteBuffer.wrap(digest).getLong() & Long.MAX_VALUE;
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
