package io.github.hienan502.bitee.recipe;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

/** The dish has no recipe, or does not exist. */
public class RecipeNotFoundException extends ApiException {

    public RecipeNotFoundException(long dishId) {
        super(HttpStatus.NOT_FOUND, "RECIPE_NOT_FOUND", "No recipe for dish id " + dishId);
    }
}
