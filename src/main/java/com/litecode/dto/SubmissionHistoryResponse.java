package com.litecode.dto;

import java.util.List;

/**
 * Страница истории отправленных решений пользователя.
 */

public record SubmissionHistoryResponse(
        List<SubmissionListItem> items,
        int page,
        int totalPages,
        long totalElements
) {}