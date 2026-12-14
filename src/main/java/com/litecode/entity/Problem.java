package com.litecode.entity;

import jakarta.persistence.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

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

    @ElementCollection
    @CollectionTable(
            name = "problem_tags",
            joinColumns = @JoinColumn(name = "problem_id")
    )
    @Column(name = "tag", nullable = false, length = 40)
    private Set<String> tags = new HashSet<>();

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

    // Возвращает теги задачи в стабильном порядке
    public List<String> getTags() {
        return tags.stream().sorted().toList();
    }
}
