package com.n4marco.aoraforumbackend.core.repository;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import org.springframework.data.repository.Repository;

import java.util.UUID;

public interface AuditLogRepository extends Repository<AuditLog, UUID> {
    
    AuditLog save(AuditLog log);
}
