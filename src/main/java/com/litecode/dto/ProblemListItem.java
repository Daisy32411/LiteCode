package com.litecode.dto;

import java.util.List;

/** Краткие данные задачи для списка в каталоге. */

public record ProblemListItem(
        Long id,
        String title,
        String difficulty,
        boolean solved,
        List<String> tags
) {

}
