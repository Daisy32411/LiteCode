package com.litecode.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * JPA-сущность отправленного пользователем решения.
 * Хранит исходный код, состояние проверки и её результат.
 */

@Entity
@Table(name = "submissions")
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "problem_id", nullable = false)
    private Long problemId;

    @Column(nullable = false, length = 16)
    private String language;

    @Column(nullable = false, columnDefinition = "text")
    private String source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SubmissionStatus status;

    @Column(name = "runtime_ms")
    private Double runtimeMs;

    @Column(name = "memory_kb")
    private Long memoryKb;

    @Column(name = "passed_tests")
    private Integer passedTests;

    @Column(name = "total_tests")
    private Integer totalTests;

    @Column(name = "failed_test_json", columnDefinition = "text")
    private String failedTestJson;

    @Column(columnDefinition = "text")
    private String message;

    @Column(columnDefinition = "text")
    private String diagnostic;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    // Конструктор, необходимый Hibernate.
    protected Submission() {}

    // Создаёт новую попытку пользователя.
    public Submission(
            Long userId,
            Long problemId,
            String language,
            String source
    ) {
        this.userId = userId;
        this.problemId = problemId;
        this.language = language;
        this.source = source;

        this.status = SubmissionStatus.PENDING;

        this.createdAt = Instant.now();
    }

    // Возвращает попытку в очередь проверки
    public void markPending() {
        this.status = SubmissionStatus.PENDING;
    }

    // Переводит попытку в состояние выполнения.
    public void markRunning() {
        this.status = SubmissionStatus.RUNNING;
    }

    // Записывает итог проверки и время её завершения.
    public void finish(
            SubmissionStatus status,
            Double runtimeMs,
            Integer passedTests,
            Integer totalTests,
            String failedTestJson,
            String message,
            String diagnostic,
            Long memoryKb
    ) {
        this.status = status;
        this.runtimeMs = runtimeMs;
        this.passedTests = passedTests;
        this.totalTests = totalTests;
        this.failedTestJson = failedTestJson;
        this.message = message;
        this.diagnostic = diagnostic;
        this.memoryKb = memoryKb;

        this.finishedAt = Instant.now();
    }

    public Long getId() { return id; }

    public Long getUserId() { return userId; }

    public Long getProblemId() { return problemId; }

    public String getLanguage() { return language; }

    public String getSource() { return source; }

    public SubmissionStatus getStatus() { return status; }

    public Double getRuntimeMs() { return runtimeMs; }

    public Integer getPassedTests() { return passedTests; }

    public Integer getTotalTests() { return totalTests; }

    public String getFailedTestJson() { return failedTestJson; }

    public String getMessage() { return message; }

    public String getDiagnostic() { return diagnostic; }

    public Instant getCreatedAt() { return createdAt; }

    public Instant getFinishedAt() { return finishedAt; }

    public Long getMemoryKb() { return memoryKb; }
}