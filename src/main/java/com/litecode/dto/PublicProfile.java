package com.litecode.dto;

/** Публичная информация о пользователе. */
public record PublicProfile (

        String username,
        String displayName,
        String bio,
        String city,
        String githubUsername
) {}
