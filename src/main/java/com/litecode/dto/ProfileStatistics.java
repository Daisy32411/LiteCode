package com.litecode.dto;

/** Статистика решения задач пользователем. */
public record ProfileStatistics (

        int solved,
        int total,
        DifficultyProgress easy,
        DifficultyProgress medium,
        DifficultyProgress hard
) {
    public record DifficultyProgress(
            int solved,
            int total
    ) {}
}
