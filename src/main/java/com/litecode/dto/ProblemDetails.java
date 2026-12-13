package com.litecode.dto;

/** Данные задачи для страницы с условием. */

public record ProblemDetails(
        Long id,
        String title,
        String difficulty,
        String description
) {

}
