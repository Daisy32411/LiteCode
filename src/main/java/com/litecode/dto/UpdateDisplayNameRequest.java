package com.litecode.dto;

/** Новый псевдоним из формы профиля. */

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateDisplayNameRequest(
        @NotBlank
        @Size(max = 255)
        String displayName
) {

}
