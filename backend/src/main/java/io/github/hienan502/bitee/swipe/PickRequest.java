package io.github.hienan502.bitee.swipe;

import jakarta.validation.constraints.NotNull;

/** Body of {@code POST /rooms/{code}/pick}: the dish chosen as the Match. */
public record PickRequest(@NotNull Long dishId) {
}
