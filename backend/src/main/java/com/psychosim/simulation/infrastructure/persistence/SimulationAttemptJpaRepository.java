package com.psychosim.simulation.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SimulationAttemptJpaRepository extends JpaRepository<SimulationAttemptEntity, UUID> {
    Optional<SimulationAttemptEntity> findByIdAndAttemptTokenHash(UUID id, String attemptTokenHash);

    List<SimulationAttemptEntity> findTop20ByOrderByStartedAtDesc();

    List<SimulationAttemptEntity> findTop20ByStudent_IdInOrderByStartedAtDesc(List<Long> studentIds);

    List<SimulationAttemptEntity> findByStudent_IdInOrderByStartedAtDesc(List<Long> studentIds);

    long countByStatusIn(List<com.psychosim.simulation.domain.model.AttemptStatus> statuses);

    long countByStatusInAndStudent_IdIn(List<com.psychosim.simulation.domain.model.AttemptStatus> statuses, List<Long> studentIds);

    @Query("SELECT COUNT(a) FROM SimulationAttemptEntity a WHERE a.status IN ('COMPLETED', 'SAFE_EXITED') AND a.endedAt >= :since")
    long countCompletedSince(LocalDateTime since);

    @Query("SELECT COUNT(a) FROM SimulationAttemptEntity a WHERE a.status IN ('COMPLETED', 'SAFE_EXITED') AND a.endedAt >= :since AND a.student.id IN :studentIds")
    long countCompletedSinceForStudents(@Param("since") LocalDateTime since, @Param("studentIds") List<Long> studentIds);

    @Query("SELECT COALESCE(AVG(a.accumulatedScore), 0) FROM SimulationAttemptEntity a WHERE a.status IN ('COMPLETED', 'SAFE_EXITED')")
    Double averageCompletedScore();

    @Query("SELECT COALESCE(AVG(a.accumulatedScore), 0) FROM SimulationAttemptEntity a WHERE a.status IN ('COMPLETED', 'SAFE_EXITED') AND a.student.id IN :studentIds")
    Double averageCompletedScoreForStudents(@Param("studentIds") List<Long> studentIds);

    List<SimulationAttemptEntity> findTop10ByOrderByStartedAtDesc();

    Optional<SimulationAttemptEntity> findFirstByStudent_IdAndCaseVersion_IdAndStatusOrderByStartedAtDesc(
            Long studentId, Long caseVersionId, com.psychosim.simulation.domain.model.AttemptStatus status);

    Optional<SimulationAttemptEntity> findByIdAndStudent_IdIn(UUID id, List<Long> studentIds);

    List<SimulationAttemptEntity> findByStudent_IdAndCaseVersion_IdAndStatus(
            Long studentId, Long caseVersionId, com.psychosim.simulation.domain.model.AttemptStatus status);

    List<SimulationAttemptEntity> findByStudent_IdOrderByStartedAtDesc(Long studentId);

    @Query("""
            SELECT a FROM SimulationAttemptEntity a
            JOIN FETCH a.caseVersion cv
            JOIN FETCH cv.simulationCase
            JOIN FETCH a.student
            WHERE a.student.id = :studentId
            ORDER BY a.startedAt DESC
            """)
    List<SimulationAttemptEntity> findHistoryByStudentId(@Param("studentId") Long studentId);

    @Query("""
            SELECT a FROM SimulationAttemptEntity a
            WHERE a.caseVersion.id = :caseVersionId
              AND a.student.id IN :studentIds
            ORDER BY a.startedAt DESC
            """)
    List<SimulationAttemptEntity> findByCaseVersionIdAndStudentIds(@Param("caseVersionId") Long caseVersionId, @Param("studentIds") List<Long> studentIds);
}
