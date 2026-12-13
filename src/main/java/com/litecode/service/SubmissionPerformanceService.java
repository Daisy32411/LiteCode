package com.litecode.service;

import com.litecode.dto.PerformanceBucket;
import com.litecode.dto.PerformanceMetric;
import com.litecode.dto.SubmissionPerformance;
import com.litecode.entity.Submission;
import com.litecode.entity.SubmissionStatus;
import com.litecode.repository.SubmissionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Рассчитывает статистику производительности решения
 * и распределение результатов других успешных попыток.
 */

@Service
public class SubmissionPerformanceService {

    private static final int BUCKET_COUNT = 12;

    private final SubmissionRepository submissionRepository;

    public SubmissionPerformanceService(
            SubmissionRepository submissionRepository
    ) {
        this.submissionRepository = submissionRepository;
    }


    // Получает глобальную статистику конкретной попытки
    public SubmissionPerformance performance(
            Long userId,
            Long problemId,
            Long submissionId
    ) {
        Submission submission = submissionRepository
                .findByIdAndUserIdAndProblemId(submissionId, userId, problemId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Submission not found"
                ));

        if (submission.getStatus() != SubmissionStatus.PASSED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Performance is available only for accepted submissions"
            );
        }

        List<Double> runtimes = submissionRepository
                .findOtherAcceptedRuntimes(
                        submission.getProblemId(),
                        submission.getLanguage(),
                        SubmissionStatus.PASSED,
                        submission.getTotalTests(),
                        submission.getId()
                );

        List<Long> memories = submissionRepository
                .findOtherAcceptedMemory(
                        submission.getProblemId(),
                        submission.getLanguage(),
                        SubmissionStatus.PASSED,
                        submission.getTotalTests(),
                        submission.getId()
                );

        ArrayList<Double> memoryValues = new ArrayList<>();

        for (Long memory : memories) {
            memoryValues.add(memory.doubleValue());
        }

        Double memoryKb = (submission.getMemoryKb() == null)
                ? null : submission.getMemoryKb().doubleValue();

        PerformanceMetric runtimeMetric = buildMetric(
                submission.getRuntimeMs(),
                runtimes
        );

        PerformanceMetric memoryMetric = buildMetric(
                memoryKb,
                memoryValues
        );

        return new SubmissionPerformance(
                runtimeMetric,
                memoryMetric
        );
    }


    // Рассчитывает процент других решений,
    // которые потребляют больше времени или памяти
    private Double calculateBeats(
            double value,
            List<Double> otherValues
    ) {
        if (otherValues.isEmpty()) {
            return null;
        }

        long sloweCount = 0;

        for (Double otherValue : otherValues) {
            if (otherValue > value) {
                sloweCount++;
            }
        }

        return 100.0 * sloweCount / otherValues.size();
    }

    // Определяет индекс столбца графика для значения
    private int bucketIndex(
            double value,
            double min,
            double width
    ) {
        int index = (int) ((value - min) / width);

        index = Math.max(0, index);
        index = Math.min(index, BUCKET_COUNT - 1);

        return index;
    }

    // Собирает статистику по времени или памяти для одной попытки
    private PerformanceMetric buildMetric(Double value, List<Double> otherValue) {
        int comparedCount = otherValue.size();

        if (value == null || comparedCount == 0) {
            return new PerformanceMetric(
                    value,
                    comparedCount,
                    null,
                    List.of()
            );
        }

        Double beatsPercent = calculateBeats(value, otherValue);

        double min = Math.min(value, Collections.min(otherValue));
        double max = Math.max(value, Collections.max(otherValue));

        if (min == max) {
            return new PerformanceMetric(
                    value,
                    comparedCount,
                    beatsPercent,
                    List.of(new PerformanceBucket(
                            min,
                            max,
                            comparedCount,
                            true
                            )
                    )
            );
        }

        double width = (max - min) / BUCKET_COUNT;
        long[] counts = new long[BUCKET_COUNT];

        for (double measurement : otherValue) {
            int index = bucketIndex(measurement, min, width);
            counts[index]++;
        }

        int selectedIndex = bucketIndex(value, min, width);
        List<PerformanceBucket> buckets = new ArrayList<>();

        for (int i = 0; i < BUCKET_COUNT; i++) {
            double lower = min + i * width;
            double upper = i == BUCKET_COUNT - 1 ? max : min + (i + 1) * width;

            buckets.add(new PerformanceBucket(
                    lower,
                    upper,
                    counts[i],
                    i == selectedIndex
            ));
        }

        return new PerformanceMetric(value, comparedCount, beatsPercent, buckets);
    }
}