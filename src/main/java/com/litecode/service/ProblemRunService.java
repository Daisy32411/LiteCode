package com.litecode.service;

import com.litecode.dto.RunProblemRequest;
import com.litecode.dto.RunProblemResponse;
import com.litecode.exception.ProblemNotFoundException;
import com.litecode.repository.ProblemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Сервис запуска пользовательских решений.
 * Проверяет входящий запрос, вызывает Java-исполнитель
 * и возвращает результат проверки.
 */

@Service
public class ProblemRunService {

    private final ProblemRepository problemRepository;
    private final JavaRunner javaRunner;

    public ProblemRunService(
            ProblemRepository problemRepository,
            JavaRunner javaRunner
    ) {
        this.problemRepository = problemRepository;
        this.javaRunner = javaRunner;
    }

    // Проверяет возможность запуска решения
    public void validateRun(Long problemId, RunProblemRequest request) {
        if (!problemRepository.existsById(problemId)) {
            throw new ProblemNotFoundException();
        }

        if (!request.language().equals("java")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only Java is supported"
            );
        }
    }

    // Запускает решение и формирует ответ для клиента
    public RunProblemResponse run(
            Long problemId,
            RunProblemRequest request
    ) {
        validateRun(problemId, request);

        JavaRunner.RunResult result = request.args() == null
                ? javaRunner.run(problemId, request.source())
                : javaRunner.run(problemId, request.source(), RunMode.CUSTOM, request.args());

        return new RunProblemResponse(
                result.status(),
                result.runtimeMs(),
                result.answer(),
                result.memoryKb()
        );
    }
}