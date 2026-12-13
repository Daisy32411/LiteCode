package com.litecode.dto;

/** Краткие данные задачи для списка в каталоге. */

public record ProblemListItem(
        Long id,
        String title,
        String difficulty,
        boolean solved
) {

}
