package com.litecode.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

/** Запрос на обновление информации профиля пользователя. */
public record UpdateProfileRequest(
        @NotBlank
        @Size(max = 255)
        String displayName,

        @Size(max = 500)
        String bio,

        @Size(max = 100)
        String city,

        @Size(max = 39)
        @Pattern(
                regexp = "^$|^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$",
                message = "Invalid GitHub username"
        )
        String githubUsername
) {

}
