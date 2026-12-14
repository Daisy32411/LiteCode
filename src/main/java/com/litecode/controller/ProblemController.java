package com.litecode.controller;

/** HTTP-эндпоинты каталога задач. */

import com.litecode.dto.*;
import com.litecode.service.ProblemRunService;
import com.litecode.service.ProblemService;
import com.litecode.service.SubmissionPerformanceService;
import com.litecode.service.SubmissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
public class ProblemController {

    private final ProblemService problemService;
    private final ProblemRunService problemRunService;
    private final SubmissionService submissionService;
    private final SubmissionPerformanceService submissionPerformanceService;

    public ProblemController(
            ProblemService problemService,
            ProblemRunService problemRunService,
            SubmissionService submissionService,
            SubmissionPerformanceService submissionPerformanceService
    ) {
        this.problemService = problemService;
        this.problemRunService = problemRunService;
        this.submissionService = submissionService;
        this.submissionPerformanceService = submissionPerformanceService;
    }

    @GetMapping("/api/problems")
    public List<ProblemListItem> listProblems(@AuthenticationPrincipal Jwt jwt) {
        return problemService.listProblems(getUserId(jwt));
    }

    @GetMapping("/api/problems/{id}")
    public ProblemDetails getProblem(@PathVariable("id") Long id) {
        return problemService.getProblem(id);
    }

    @PostMapping("/api/problems/{id}/runs")
    public RunProblemResponse runProblem(
            @PathVariable("id") Long id,
            @Valid @RequestBody RunProblemRequest request
    ) {
        return problemRunService.run(id, request);
    }

    // Создаёт новую попытку проверки решения
    @PostMapping("/api/problems/{problemId}/submissions")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public SubmissionListItem submit(
            @PathVariable("problemId") Long problemId,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody RunProblemRequest request
    ) {
        Long userId = getUserId(jwt);

        return submissionService.submit(
                userId,
                problemId,
                request
        );
    }

    // Возвращает историю решений текущего пользователя
    @GetMapping("/api/problems/{problemId}/submissions")
    public SubmissionHistoryResponse submissions(
            @PathVariable("problemId") Long problemId,
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size
    ) {
        Long userId = getUserId(jwt);

        return submissionService.history(
                userId,
                problemId,
                page,
                size
        );
    }

    // Возвращает подробный результат конкретной попытки.
    @GetMapping("/api/problems/{problemId}/submissions/{submissionId}")
    public SubmissionDetails submissionDetails(
            @PathVariable("problemId") Long problemId,
            @PathVariable("submissionId") Long submissionId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = getUserId(jwt);

        return submissionService.details(
                userId,
                problemId,
                submissionId
        );
    }

    // Возвращает статистику времени и памяти принятой попытки
    @GetMapping("/api/problems/{problemId}/submissions/{submissionId}/performance")
    public SubmissionPerformance submissionPerformance(
            @PathVariable("problemId") Long problemId,
            @PathVariable("submissionId") Long submissionId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = getUserId(jwt);

        return submissionPerformanceService.performance(
                userId,
                problemId,
                submissionId
        );
    }

    // Отдаёт прогресс пользователя, чей токен пришёл в запросе
    @GetMapping("/api/problems/progress")
    public ProblemProgress getProgress(@AuthenticationPrincipal Jwt jwt) {
        Long userId = getUserId(jwt);

        return problemService.getProgress(userId);
    }

    // Извлекает ID авторизованного пользователя из JWT
    private Long getUserId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return Long.valueOf(jwt.getSubject());
    }
}
