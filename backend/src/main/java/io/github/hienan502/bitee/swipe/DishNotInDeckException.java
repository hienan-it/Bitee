package io.github.hienan502.bitee.swipe;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

public class DishNotInDeckException extends ApiException {

    public DishNotInDeckException(long dishId) {
        super(HttpStatus.BAD_REQUEST, "DISH_NOT_IN_DECK", "Dish " + dishId + " is not in this room's deck");
    }
}
