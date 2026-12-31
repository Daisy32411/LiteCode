package com.litecode.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String username;

    @Column(name = "display_name", nullable = false, length = 255)
    private String displayName;
    private String email;
    private String passwordHash;

    @Column(length = 500)
    private String bio;

    @Column(length = 100)
    private String city;

    @Column(name = "github_username", length = 39)
    private String githubUsername;

    protected User() {

    }

    public User(
            String username,
            String email,
            String passwordHash
    ) {
        this.username = username;
        this.displayName = username;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getDisplayName() {
        return this.displayName;
    }

    public void changeDisplayName(String displayName) {
        this.displayName = displayName.strip();
    }

    // Обновляет дополнительную информацию профиля
    public void updateProfileDetails(
            String bio,
            String city,
            String githubUsername
    ) {
        this.bio = normalizeOptionalField(bio);
        this.city = normalizeOptionalField(city);
        this.githubUsername = normalizeOptionalField(githubUsername);

    }

    // Удаляет лишние пробелы и преобразует пустые строки в null
    private String normalizeOptionalField(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.strip();
    }

    public String getEmail() {
        return email;
    }

    public String getBio() {
        return bio;
    }

    public String getGithubUsername() {
        return githubUsername;
    }

    public String getCity() {
        return city;
    }
}
