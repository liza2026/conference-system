package com.guseva.conference_system.exception;

/** У пользователя нет прав на это действие или на эти данные. */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
