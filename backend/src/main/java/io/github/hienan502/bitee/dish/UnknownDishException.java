package io.github.hienan502.bitee.dish;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

/** The dish does not exist or is not active. */
public class UnknownDishException extends ApiException {

    public UnknownDishException(long dishId) {
        super(HttpStatus.BAD_REQUEST, "UNKNOWN_DISH", "Unknown dish id: " + dishId);
    }
}
