package com.litecode.repository;

import com.litecode.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmail(String email);
    Optional<User> findByEmail(String email);


    // Ищет пользователя по username без учёта регистра
    Optional<User> findByUsernameIgnoreCase(String username);

    // Проверяет, занят ли username
    boolean existsByUsernameIgnoreCase(String username);
}
