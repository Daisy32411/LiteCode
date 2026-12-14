package com.litecode.dto;

import java.util.List;

/** Прогресс пользователя по каталогу и отдельным темам. */

public record ProblemProgress(
        int solved,
        int total,
        List<TopicProgress> topics
) {
    public record TopicProgress(
            String tag,
            int solved,
            int total
    ) {}
}
