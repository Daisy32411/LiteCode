package com.litecode.service;

import java.util.Optional;

public enum ProgrammingLanguage {

    JAVA("java"),
    PYTHON("python"),
    JAVASCRIPT("javascript"),
    TYPESCRIPT("typescript"),
    CPP("cpp"),
    GO("go");

    private final String id;

    ProgrammingLanguage(String id) {
        this.id = id;
    }

    public String id() {
        return id;
    }

    public static Optional<ProgrammingLanguage> fromId(String id) {
        for (ProgrammingLanguage language : values()) {
            if (language.id().equals(id)) {
                return Optional.of(language);
            }
        }

        return Optional.empty();
    }
}
