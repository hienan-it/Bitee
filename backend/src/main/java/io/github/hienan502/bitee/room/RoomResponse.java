package io.github.hienan502.bitee.room;

import java.time.Instant;
import java.util.List;

import io.github.hienan502.bitee.dish.DishResponse;

/**
 * Room state for {@code GET /rooms/{code}} and the swipe response.
 *
 * @param matchedDish the Match when {@code status} is {@code MATCHED}, else {@code null}
 * @param top3 when {@code status} is {@code EXHAUSTED}: up to 3 liked dishes, most liked first
 *     (empty if nothing was liked); empty in every other status
 */
public record RoomResponse(
        String code,
        RoomStatus status,
        RoomFilters filters,
        int deckSize,
        List<MemberResponse> members,
        DishResponse matchedDish,
        List<RankedDish> top3,
        Instant createdAt,
        Instant expiresAt) {

    public record MemberResponse(long id, String displayName, int swipedCount, boolean finished) {
    }

    public record RankedDish(DishResponse dish, int likes) {
    }
}
