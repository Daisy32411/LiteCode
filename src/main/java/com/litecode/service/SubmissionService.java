package com.litecode.service;

import com.litecode.dto.RunProblemRequest;
import com.litecode.dto.SubmissionDetails;
import com.litecode.dto.SubmissionHistoryResponse;
import com.litecode.dto.SubmissionListItem;
import com.litecode.entity.Submission;
import com.litecode.repository.SubmissionRepository;
import com.litecode.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Управляет отправленными решениями пользователя:
 * создаёт попытки и предоставляет историю проверок.
 */

@Service
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final ProblemRunService problemRunService;
    private final JsonMapper jsonMapper;

    public SubmissionService(
            SubmissionRepository submissionRepository,
            UserRepository userRepository,
            ProblemRunService problemRunService,
            JsonMapper jsonMapper
    ) {
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.problemRunService = problemRunService;
        this.jsonMapper = jsonMapper;
    }

    // Создаёт новую попытку со статусом PENDING
    public SubmissionListItem submit(
            Long userId,
            Long problemId,
            RunProblemRequest request
    ) {
        ProgrammingLanguage language = problemRunService.validateRun(problemId, request);

        if (!userRepository.existsById(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account not found"
            );
        }

        Submission submission = new Submission(
                userId,
                problemId,
                language.id(),
                request.source()
        );

        submission = submissionRepository.save(submission);

        return toListItem(submission);
    }

    // Возвращает страницу истории решений конкретной задачи
    public SubmissionHistoryResponse history(
            Long userId,
            Long problemId,
            int page,
            int size
    ) {
        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters"
            );
        }

        PageRequest pageable = PageRequest.of(page, size);

        Page<Submission> submissions = submissionRepository.findByUserIdAndProblemIdOrderByIdDesc(
                userId,
                problemId,
                pageable
        );

        Page<SubmissionListItem> items = submissions.map(
                this::toListItem
        );

        return new SubmissionHistoryResponse(
                items.getContent(),
                items.getNumber(),
                items.getTotalPages(),
                items.getTotalElements()
        );
    }

    // Преобразует JPA-сущность в краткий DTO
    private SubmissionListItem toListItem(Submission submission) {
        return new SubmissionListItem(
                submission.getId(),
                submission.getProblemId(),
                submission.getLanguage(),
                submission.getStatus(),
                submission.getRuntimeMs(),
                submission.getPassedTests(),
                submission.getTotalTests(),
                submission.getCreatedAt(),
                submission.getFinishedAt(),
                submission.getMemoryKb()
        );
    }

    // Получает подробную информацию об отправленном решении.
    public SubmissionDetails details(
            Long userId,
            Long problemId,
            Long submissionId
    ) {
        Submission submission =
                submissionRepository.findByIdAndUserIdAndProblemId(
                        submissionId,
                        userId,
                        problemId
                ).orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Submission not found"
                ));

        return toDetails(submission);
    }

    // Преобразует сущность в подробный DTO отправленного решения
    private SubmissionDetails toDetails(Submission submission) {
        JavaRunner.FailedTest failedTest = null;

        if (submission.getFailedTestJson() != null) {
            failedTest = jsonMapper.readValue(
                    submission.getFailedTestJson(),
                    JavaRunner.FailedTest.class
            );
        }

        return new SubmissionDetails(
                submission.getId(),
                submission.getProblemId(),
                submission.getLanguage(),
                submission.getSource(),
                submission.getStatus(),
                submission.getRuntimeMs(),
                submission.getPassedTests(),
                submission.getTotalTests(),
                failedTest,
                submission.getMessage(),
                submission.getDiagnostic(),
                submission.getCreatedAt(),
                submission.getFinishedAt(),
                submission.getMemoryKb()
        );
    }
}
