package io.github.hienan502.bitee.room;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /rooms}. Only solo rooms exist until group rooms ship (ROADMAP Phase 3),
 * so {@code solo} must be {@code true}. {@code displayName} and {@code filters} are optional.
 */
public record CreateRoomRequest(
        @Size(max = 100) String displayName,
        RoomFilters filters,
        @NotNull @AssertTrue(message = "only solo rooms are supported for now") Boolean solo) {
}
