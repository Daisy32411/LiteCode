package com.litecode.service;

import com.litecode.dto.ProblemDetails;
import com.litecode.dto.ProblemListItem;
import com.litecode.dto.ProblemProgress;
import com.litecode.entity.Problem;
import com.litecode.entity.SubmissionStatus;
import com.litecode.exception.ProblemNotFoundException;
import com.litecode.repository.ProblemRepository;
import com.litecode.repository.SubmissionRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import com.litecode.dto.ProfileStatistics;

import java.util.List;
import java.util.Set;
import java.util.TreeMap;

/** Собирает каталог, условия задач и прогресс пользователя. */

@Service
public class ProblemService {

    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;

    public ProblemService(
            ProblemRepository problemRepository,
            SubmissionRepository submissionRepository
    ) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
    }

    // Возвращает задачи с тегами и отметкой, решены ли они пользователем
    public List<ProblemListItem> listProblems(Long userId) {
        Set<Long> solvedIds = Set.copyOf(submissionRepository.findSolvedProblemIds(
                userId,
                SubmissionStatus.PASSED
        ));

        List<Problem> problems = problemRepository.findAll(Sort.by("id"));

        return problems.stream()
                .map(problem -> new ProblemListItem(
                        problem.getId(),
                        problem.getTitle(),
                        problem.getDifficulty(),
                        solvedIds.contains(problem.getId()),
                        problem.getTags()
                ))
                .toList();
    }

    // Возвращает условие и теги одной задачи
    public ProblemDetails getProblem(Long id) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(ProblemNotFoundException::new);

        return new ProblemDetails(
                problem.getId(),
                problem.getTitle(),
                problem.getDifficulty(),
                problem.getDescription(),
                problem.getTags()
        );
    }

    // Считает общий прогресс и прогресс по каждой теме
    public ProblemProgress getProgress(Long userId) {
        List<ProblemListItem> problems = listProblems(userId);

        int solvedTotal  = 0;
        TreeMap<String, ProblemProgress.TopicProgress> topics = new TreeMap<>();

        for (ProblemListItem problem : problems) {
            int solved = problem.solved() ? 1 : 0;

            solvedTotal += solved;

            for (String tag : problem.tags()) {
                topics.merge(
                        tag,
                        new ProblemProgress.TopicProgress(tag, solved, 1),
                        (current, added) -> new ProblemProgress.TopicProgress(
                                tag,
                                current.solved() + added.solved(),
                                current.total() + added.total()
                        )
                );
            }
        }

        return new ProblemProgress(solvedTotal, problems.size(), List.copyOf(topics.values()));
    }

    // Подсчитывает прогресс по определённой сложности
    private ProfileStatistics.DifficultyProgress calculateDifficultyProgress(
            List<ProblemListItem> problems,
            String difficulty
    ) {
        int solved = 0;
        int total = 0;

        for (ProblemListItem problem : problems) {
            if (difficulty != problem.difficulty()) {
                continue;
            }
        }
    }
}
