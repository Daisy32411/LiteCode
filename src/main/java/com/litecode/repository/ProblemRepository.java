package com.litecode.repository;

import com.litecode.entity.Problem;

/** Доступ к задачам в PostgreSQL через Spring Data JPA. */

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProblemRepository extends JpaRepository<Problem, Long> {

    // Загружает каталог вместе с тегами
    @Override
    @EntityGraph(attributePaths = "tags")
    List<Problem> findAll(Sort sort);

    // Загружает одну задачу вместе с тегами
    @Override
    @EntityGraph(attributePaths = "tags")
    Optional<Problem> findById(Long id);
}
