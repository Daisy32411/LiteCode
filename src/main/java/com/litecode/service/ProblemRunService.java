package com.litecode.service;

import com.litecode.dto.RunProblemRequest;
import com.litecode.dto.RunProblemResponse;
import com.litecode.exception.ProblemNotFoundException;
import com.litecode.repository.ProblemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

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

        String language = request.language();

        if (!request.language().equals("java") && !request.language().equals("python")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only Java and Python is supported"
            );
        }
    }

    // Запускает решение и формирует ответ для клиента
    public RunProblemResponse run(
            Long problemId,
            RunProblemRequest request
    ) {
        validateRun(problemId, request);

        List<Object> args = request.args();
        String language = request.language();
        RunMode mode = (args == null) ? RunMode.SAMPLE : RunMode.CUSTOM;

        JavaRunner.RunResult result = javaRunner.run(
                problemId,
                request.source(),
                mode,
                args,
                language
        );

        return new RunProblemResponse(
                result.status(),
                result.runtimeMs(),
                result.answer(),
                result.memoryKb()
        );
    }
}