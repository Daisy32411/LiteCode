package com.litecode.dto;

/** Ник и email текущего пользователя для страницы профиля. */
public record AccountProfile(

        String username,
        String email,
        String displayName,
        String bio,
        String city,
        String githubUsername
) {

}
