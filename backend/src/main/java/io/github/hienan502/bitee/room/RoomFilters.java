package io.github.hienan502.bitee.room;

import java.util.List;
import java.util.Objects;

import io.github.hienan502.bitee.dish.Region;

/**
 * Filters chosen when a room is created, stored as {@code room.filters} (jsonb).
 * Same meaning as the {@code GET /dishes} parameters (ADR 005). Normalised (sorted, no
 * duplicates, never null) so equal choices are stored the same way.
 */
public record RoomFilters(List<Long> tags, List<Region> regions) {

    public static final RoomFilters NONE = new RoomFilters(List.of(), List.of());

    public RoomFilters {
        tags = tags == null ? List.of()
                : tags.stream().filter(Objects::nonNull).distinct().sorted().toList();
        regions = regions == null ? List.of()
                : regions.stream().filter(Objects::nonNull).distinct().sorted().toList();
    }
}
