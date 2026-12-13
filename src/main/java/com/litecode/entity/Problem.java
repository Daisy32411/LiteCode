package com.litecode.entity;

import jakarta.persistence.*;

/** JPA-сущность, которая описывает задачу из таблицы problems. */

@Entity
@Table(name = "problems")
public class Problem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String description;
    private String difficulty;

    protected Problem() {}

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public String getDescription() { return description; }
}
