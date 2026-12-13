package com.litecode.exception;

/**
 * Преобразует ошибки запуска решения
 * в структурированный HTTP-ответ.
 */

import com.litecode.controller.ProblemController;

/** Превращает ошибки каталога задач в HTTP-ответы. */

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice(assignableTypes = ProblemController.class)
public class ProblemExceptionHandler {

    @ExceptionHandler(ProblemNotFoundException.class)
    public ProblemDetail handleNotFound() {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.NOT_FOUND,
                "Problem not found"
        );
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail handleRunError(ResponseStatusException exception) {
        String message = exception.getReason();

        if (message == null || message.isBlank()) {
            message = "Request failed";
        }

        return ProblemDetail.forStatusAndDetail(
                exception.getStatusCode(),
                message
        );
    }
}
