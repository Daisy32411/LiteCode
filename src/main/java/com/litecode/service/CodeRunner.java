package com.litecode.service;

import java.util.List;

/**
 * Универсальный исполнитель пользовательских решений.
 * Поддерживает различные языки программирования
 * и режимы проверки задач.
 */

public interface CodeRunner {

    // Информация о первом непройденном тесте.
    record FailedTest(
            int id,
            String name,
            List<Object> args,
            Object expected,
            Object actual,
            boolean hasActual,
            String message,
            String diagnostic
    ) {}

    // Итоговый результат проверки решения.
    record RunResult(
            String status,
            double runtimeMs,
            Object answer,
            Integer passedTests,
            Integer totalTests,
            FailedTest failedTest,
            String message,
            String diagnostic,
            Long memoryKb
    ) {}

    RunResult run(
            Long problemId,
            String source,
            RunMode mode,
            List<Object> args,
            String language
    );

    // Запускает пример или все тесты
    default RunResult run(
            Long problemId,
            String source,
            RunMode mode) {
        return run(
                problemId,
                source,
                mode,
                null,
                "java"
        );
    }

    default RunResult run(Long problemId, String source) {
        return run(
                problemId,
                source,
                RunMode.SAMPLE
        );
    }
}
