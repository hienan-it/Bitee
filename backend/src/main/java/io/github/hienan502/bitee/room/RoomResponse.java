package io.github.hienan502.bitee.room;

import java.time.Instant;
import java.util.List;

/** Room state for {@code GET /rooms/{code}}. Swipe progress and the result arrive with P1-2b. */
public record RoomResponse(
        String code,
        RoomStatus status,
        RoomFilters filters,
        int deckSize,
        List<MemberResponse> members,
        Instant createdAt,
        Instant expiresAt) {

    public record MemberResponse(long id, String displayName, boolean finished) {

        static MemberResponse from(RoomMember member) {
            return new MemberResponse(member.getId(), member.getDisplayName(), member.getFinishedAt() != null);
        }
    }
}
