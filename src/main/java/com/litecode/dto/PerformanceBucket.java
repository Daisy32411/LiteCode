package com.litecode.dto;

/**
 * Один столбец графика распределения результатов.
 */

public record PerformanceBucket(
        double lower,
        double upper,
        long count,
        boolean selected
) {}