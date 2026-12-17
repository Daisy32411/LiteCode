package com.litecode.service;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.Set;
import java.util.List;

/**
 * HTTP-клиент сервиса выполнения пользовательских решений.
 * Отправляет исходный код исполнителю и получает
 * результаты проверки.
 */

public class HttpCodeRunner implements CodeRunner {

    private final RestClient restClient;
    private final URI runnerUri;

    private static final Set<String> VALID_STATUSES = Set.of(
            "PASSED",
            "WRONG_ANSWER",
            "COMPILE_ERROR",
            "RUNTIME_ERROR",
            "TIME_LIMIT_EXCEEDED",
            "OUTPUT_LIMIT_EXCEEDED"
    );

    public HttpCodeRunner(
            RestClient restClient,
            URI runnerUri
    ) {
        this.restClient = restClient;
        this.runnerUri = runnerUri;
    }

    // Запускает решение и проверяет корректность ответа исполнителя
    @Override
    public RunResult run(
            Long problemId,
            String source,
            RunMode mode,
            List<Object> args,
            String language
    ) {
        RunResponse response = requestRun(problemId, source, mode, args, language);

        if (response == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Runner returned an empty response"
            );
        }

        String status = response.status();
        boolean validStatus = mode == RunMode.CUSTOM
                ? "COMPLETED".equals(status)
                : status != null && VALID_STATUSES.contains(status);

        if (!validStatus) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Runner returned an invalid status: " + status
            );
        }

        if (response.runtimeMs() == null ||
                response.runtimeMs() < 0 ||
                response.runtimeMs().isNaN() ||
                response.runtimeMs().isInfinite()
        ) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Runner returned an invalid execution time"
            );
        }

        if (response.memoryKb != null && response.memoryKb <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Runner returned an invalid memory measurement"
            );
        }

        if (mode == RunMode.ALL_TESTS) {
            if (response.passedTests == null ||
                    response.totalTests == null ||
                    response.totalTests() <= 0 ||
                    response.passedTests < 0||
                    response.passedTests > response.totalTests) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Runner returned invalid test counts"
                );
            }
        }

        return new RunResult(
                response.status(),
                response.runtimeMs(),
                response.answer,
                response.passedTests,
                response.totalTests,
                response.failedTest,
                response.message,
                response.diagnostic,
                response.memoryKb
        );
    }

    private record RunnerError(String error) {}

    // HTTP-запрос на проверку пользовательского решения.
    private record RunRequest(
            Long problemId,
            String source,
            RunMode mode,
            List<Object> args,
            String language
    ) {}

    // HTTP-ответ с подробными результатами проверки.
    private record RunResponse(
            Object answer,
            String status,
            Double runtimeMs,
            Integer passedTests,
            Integer totalTests,
            FailedTest failedTest,
            String message,
            String diagnostic,
            Long memoryKb
    ) {}

    // Извлекает сообщение об ошибке из HTTP-ответа worker.
    // Если ответ повреждён, возвращает запасное сообщение
    private String readRunnerError(
            RestClientResponseException exception,
            String fallback
    ) {
        try {
            RunnerError error = exception.getResponseBodyAs(RunnerError.class);

            if (error != null &&
                    error.error() != null &&
                    !error.error().isBlank()
            ) {
                return error.error();
            }
        } catch (RuntimeException ignored) {
            // Допускаем, что преобразование повреждённого
        }

        return fallback;
    }

    // Отправляет HTTP-запрос на выполнение решения
    // и преобразует ошибки worker в ошибки API
    private RunResponse requestRun(
            Long problemId,
            String source,
            RunMode mode,
            List<Object> args,
            String language
    ) {
        try {
             return restClient.post()
                    .uri(runnerUri.resolve("/run"))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new RunRequest(problemId, source, mode, args, language))
                    .retrieve()
                    .body(RunResponse.class);
        } catch (RestClientResponseException exception) {
            int status = exception.getStatusCode().value();

            if (status == 400 && mode == RunMode.CUSTOM) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        readRunnerError(exception, "Invalid custom test arguments")
                );
            }

            if (status == 422) {
                throw new ResponseStatusException(
                        HttpStatusCode.valueOf(422),
                        readRunnerError(exception, "Solution execution failed")
                );
            } else if (status == 503) {
                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        readRunnerError(exception, "Code runner is unavailable")
                );
            } else if (status == 413) {
                throw new ResponseStatusException(
                        HttpStatusCode.valueOf(413),
                        "Source code is too large"
                );
            } else if (status == 404) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This problem does not support code execution yet"
                );
            } else {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Code runner returned an unexpected response"
                );
            }
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Code runner is unavailable"
            );
        } catch (RestClientException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Failed to communicate with code runner"
            );
        }
    }
}