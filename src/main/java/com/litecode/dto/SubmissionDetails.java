package com.litecode.dto;

import com.litecode.entity.SubmissionStatus;
import com.litecode.service.CodeRunner;
import java.time.Instant;

/**
 * Подробная информация о попытке:
 * исходный код, результаты тестирования и ошибки.
 */

public record SubmissionDetails(
        Long id,
        Long problemId,
        String language,
        String source,
        SubmissionStatus status,
        Double runtimeMs,
        Integer passedTests,
        Integer totalTests,
        CodeRunner.FailedTest failedTest,
        String message,
        String diagnostic,
        Instant createdAt,
        Instant finishedAt,
        Long memoryKb
) {}