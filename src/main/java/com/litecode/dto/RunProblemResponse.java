package com.litecode.dto;

/**
 * Результат проверки решения на открытом примере.
 */

public record RunProblemResponse(
        String status,
        double runtimeMs,
        Object answer,
        Long memoryKb
) {}