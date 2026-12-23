package io.github.hienan502.bitee.swipe;

import jakarta.validation.constraints.NotNull;

/** Body of {@code POST /rooms/{code}/swipes}: right swipe = {@code liked: true}. */
public record SwipeRequest(@NotNull Long dishId, @NotNull Boolean liked) {
}
