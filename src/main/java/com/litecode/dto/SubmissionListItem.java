package com.litecode.dto;

import com.litecode.entity.SubmissionStatus;
import java.time.Instant;

/**
 * Краткая информация об отправленном решении
 * для отображения истории попыток.
 */

public record SubmissionListItem(
        Long id,
        Long problemId,
        String language,
        SubmissionStatus status,
        Double runtimeMs,
        Integer passedTests,
        Integer totalTests,
        Instant createdAt,
        Instant finishedAt,
        Long memoryKb
) {}