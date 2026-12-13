package com.litecode.repository;

import com.litecode.entity.Submission;
import com.litecode.entity.SubmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Обеспечивает доступ к истории отправленных решений
 * в PostgreSQL.
 */

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    Page<Submission> findByUserIdAndProblemIdOrderByIdDesc(
            Long userId,
            Long problemId,
            Pageable pageable
    );

    Optional<Submission> findByIdAndUserIdAndProblemId(
            Long id,
            Long userId,
            Long problemId
    );

    Optional<Submission> findFirstByStatusOrderByIdAsc(
            SubmissionStatus status
    );

    List<Submission> findAllByStatus(
            SubmissionStatus status
    );

    @Query("""
    SELECT s.runtimeMs
    FROM Submission s
    WHERE s.problemId = :problemId
      AND s.language = :language
      AND s.status = :status
      AND s.totalTests = :totalTests
      AND s.id <> :submissionId
      AND s.runtimeMs IS NOT NULL
    """)
    List<Double> findOtherAcceptedRuntimes(
            @Param("problemId") Long problemId,
            @Param("language") String language,
            @Param("status") SubmissionStatus status,
            @Param("totalTests") Integer totalTests,
            @Param("submissionId") Long submissionId
    );

    @Query("""
    SELECT s.memoryKb
    FROM Submission s
    WHERE s.problemId = :problemId
      AND s.language = :language
      AND s.status = :status
      AND s.totalTests = :totalTests
      AND s.id <> :submissionId
      AND s.memoryKb IS NOT NULL
    """)
    List<Long> findOtherAcceptedMemory(
            @Param("problemId") Long problemId,
            @Param("language") String language,
            @Param("status") SubmissionStatus status,
            @Param("totalTests") Integer totalTests,
            @Param("submissionId") Long submissionId
    );

    // Возвращает ID задач, которые решил пользователь.
    // Добавь @Query: выбери DISTINCT s.problemId из Submission s,
    // где s.userId = :userId и s.status = :status
    @Query("""
    SELECT DISTINCT s.problemId
    FROM Submission s
    WHERE s.userId = :userId
      AND s.status = :status
    """)
    List<Long> findSolvedProblemIds(
            @Param("userId") Long userId,
            @Param("status") SubmissionStatus status
    );

}
