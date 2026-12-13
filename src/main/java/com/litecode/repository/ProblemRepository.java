package com.litecode.repository;

import com.litecode.entity.Problem;

/** Доступ к задачам в PostgreSQL через Spring Data JPA. */

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProblemRepository extends JpaRepository<Problem, Long> {

}
