package com.litecode.dto;

/**
 * Полная статистика производительности решения.
 */

public record SubmissionPerformance(
        PerformanceMetric runtime,
        PerformanceMetric memory
) {}