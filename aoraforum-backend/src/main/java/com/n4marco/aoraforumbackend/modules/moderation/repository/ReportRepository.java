package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.Report;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    boolean existsByCaseIdAndReporterId(UUID caseId, UUID actor);

    List<Report> findByCaseIdOrderBySubmittedAtAsc(UUID caseId);

    List<Report> findByReporterIdOrderBySubmittedAtDescIdDesc(UUID actor, Pageable pageable);
}
