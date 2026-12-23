package io.github.hienan502.bitee.room;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

public class NoDishesException extends ApiException {

    public NoDishesException() {
        super(HttpStatus.BAD_REQUEST, "NO_DISHES", "No dish matches the chosen filters");
    }
}
