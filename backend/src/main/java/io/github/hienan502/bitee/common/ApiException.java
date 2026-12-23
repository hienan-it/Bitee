package io.github.hienan502.bitee.common;

import org.springframework.http.HttpStatus;

/**
 * A failure the client can act on. {@link GlobalExceptionHandler} turns it into
 * {@code { "code": ..., "message": ... }} with the given status.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
