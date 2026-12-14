package com.litecode.dto;

import java.util.List;

/** Данные задачи для страницы с условием. */

public record ProblemDetails(
        Long id,
        String title,
        String difficulty,
        String description,
        List<String> tags
) {

}
