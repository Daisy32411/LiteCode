package com.litecode.dto;

/**
    Описывает JSON, который фронтенд отправит из редактора.
 */

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record RunProblemRequest(
        @NotBlank String language,
        @NotBlank String source,
        // Аргументы своего теста в порядке параметров метода
        List<Object> args
) {

}