package com.litecode.entity;

/**
 * Состояние проверки отправленного решения.
 */

public enum SubmissionStatus {
    PENDING,
    RUNNING,
    PASSED,
    WRONG_ANSWER,
    COMPILE_ERROR,
    RUNTIME_ERROR,
    TIME_LIMIT_EXCEEDED,
    OUTPUT_LIMIT_EXCEEDED,
    JUDGE_ERROR
}