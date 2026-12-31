package com.litecode.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record RegisterRequest(

        @NotBlank
        @Pattern(
                regexp = "^[a-zA-Z0-9_]{3,24}$",
                message = "Invalid username"
        )
        String username,

        @NotBlank
        @Email
        String email,

        @NotBlank
        String password
) {
}
