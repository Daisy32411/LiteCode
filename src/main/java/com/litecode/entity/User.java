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

    public String getEmail() {
        return email;
    }
}
