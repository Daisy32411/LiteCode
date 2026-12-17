package com.litecode.service;

import com.litecode.entity.Submission;
import com.litecode.entity.SubmissionStatus;
import com.litecode.repository.SubmissionRepository;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

/**
 * Фоновый сервис проверки отправленных решений.
 * Получает попытки из очереди, выполняет тесты
 * и сохраняет результаты проверки в PostgreSQL.
 */

@Service
public class SubmissionJudgeService {

    private final Logger log =
            LoggerFactory.getLogger(SubmissionJudgeService.class);

    private final SubmissionRepository submissionRepository;
    private final JavaRunner javaRunner;
    private final JsonMapper jsonMapper;

    public SubmissionJudgeService(
            SubmissionRepository submissionRepository,
            JavaRunner javaRunner,
            JsonMapper jsonMapper
    ) {
        this.submissionRepository = submissionRepository;
        this.javaRunner = javaRunner;
        this.jsonMapper = jsonMapper;
    }

    @PostConstruct
    public void recoverInterrupted() {
        List<Submission> submissions = submissionRepository.findAllByStatus(
                SubmissionStatus.RUNNING
        );

        for (Submission submission : submissions) {
            submission.markPending();
        }

        submissionRepository.saveAll(submissions);
    }

    // Получает и проверяет очередную попытку
    @Scheduled(fixedDelay = 1000)
    public void processNext() {
        Optional<Submission> pending =
               submissionRepository.findFirstByStatusOrderByIdAsc(SubmissionStatus.PENDING);

        if (pending.isEmpty()) {
            return;
        }

        Submission submission = pending.get();

        submission.markRunning();

        submissionRepository.save(submission);

        try {
            String language = submission.getLanguage();
            JavaRunner.RunResult result = javaRunner.run(
                    submission.getProblemId(),
                    submission.getSource(),
                    RunMode.ALL_TESTS,
                    null,
                    language
            );

            SubmissionStatus status = SubmissionStatus.valueOf(result.status());

            String failedTestJson = null;

            if (result.failedTest() != null) {
                failedTestJson = jsonMapper.writeValueAsString(result.failedTest());
            }

            submission.finish(
                    status,
                    result.runtimeMs(),
                    result.passedTests(),
                    result.totalTests(),
                    failedTestJson,
                    result.message(),
                    result.diagnostic(),
                    result.memoryKb()
            );
        } catch (ResponseStatusException exception) {
            if (exception.getStatusCode().value() == 503 &&
                    "Java runner is busy".equals(exception.getReason())) {
                submission.markPending();
            } else {
                finishJudgeError(
                        submission,
                        "Java runner is unavailable or returned an error"
                );
            }
        } catch (RuntimeException exception) {
            log.error("Submission judging failed", exception);

            finishJudgeError(
                    submission,
                    "Internal judging error"
            );
        }

        submissionRepository.save(submission);
    }

    // Завершает попытку при внутренней ошибке исполнителя
    private void finishJudgeError(
            Submission submission,
            String message
    ) {
        submission.finish(
                SubmissionStatus.JUDGE_ERROR,
                null,
                null,
                null,
                null,
                message,
                null,
                null
        );
    }
}
