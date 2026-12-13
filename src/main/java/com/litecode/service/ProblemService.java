package com.litecode.service;

import com.litecode.dto.ProblemDetails;
import com.litecode.dto.ProblemListItem;
import com.litecode.entity.Problem;
import com.litecode.entity.SubmissionStatus;
import com.litecode.exception.ProblemNotFoundException;
import com.litecode.repository.ProblemRepository;
import com.litecode.repository.SubmissionRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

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
                        solvedIds.contains(problem.getId())
                ))
                .toList();
    }

    public ProblemDetails getProblem(Long id) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(ProblemNotFoundException::new);

        return new ProblemDetails(
                problem.getId(),
                problem.getTitle(),
                problem.getDifficulty(),
                problem.getDescription()
        );
    }
}
