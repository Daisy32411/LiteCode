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
 * Проверяет входящий запрос, вызывает исполнитель
 * и возвращает результат проверки.
 */

@Service
public class ProblemRunService {

    private final ProblemRepository problemRepository;
    private final CodeRunner codeRunner;

    public ProblemRunService(
            ProblemRepository problemRepository,
            CodeRunner codeRunner
    ) {
        this.problemRepository = problemRepository;
        this.codeRunner = codeRunner;
    }

    // Проверяет возможность запуска решения
    public ProgrammingLanguage validateRun(Long problemId, RunProblemRequest request) {
        if (!problemRepository.existsById(problemId)) {
            throw new ProblemNotFoundException();
        }

        String languageId = request.language();

        return ProgrammingLanguage.fromId(languageId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unsupported language: " + languageId
                ));
    }

    // Запускает решение и формирует ответ для клиента
    public RunProblemResponse run(
            Long problemId,
            RunProblemRequest request
    ) {
        ProgrammingLanguage language = validateRun(problemId, request);

        List<Object> args = request.args();
        RunMode mode = (args == null) ? RunMode.SAMPLE : RunMode.CUSTOM;

        CodeRunner.RunResult result = codeRunner.run(
                problemId,
                request.source(),
                mode,
                args,
                language.id()
        );

        return new RunProblemResponse(
                result.status(),
                result.runtimeMs(),
                result.answer(),
                result.memoryKb()
        );
    }
}