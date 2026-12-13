package com.litecode.dto;

import java.util.List;

/**
 * Статистика производительности по одной метрике:
 * времени выполнения или потреблению памяти.
 */

public record PerformanceMetric(
        Double value,
        long comparedCount,
        Double beatsPercent,
        List<PerformanceBucket> buckets
) {}