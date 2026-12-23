package io.github.hienan502.bitee.swipe;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.hienan502.bitee.dish.DishResponse;
import io.github.hienan502.bitee.room.Room;
import io.github.hienan502.bitee.room.RoomMember;
import io.github.hienan502.bitee.room.RoomMemberRepository;
import io.github.hienan502.bitee.room.RoomNotFoundException;
import io.github.hienan502.bitee.room.RoomRepository;
import io.github.hienan502.bitee.room.RoomResponse;
import io.github.hienan502.bitee.room.RoomService;
import io.github.hienan502.bitee.room.RoomStatus;

/**
 * Records swipes and moves the room to its result (SPEC §4, ADR 007). Everything runs in one
 * transaction holding the room's row lock, so the swipe, the Match check and the status change
 * cannot interleave with another swipe in the same room.
 */
@Service
public class SwipeService {

    private final RoomRepository rooms;
    private final RoomMemberRepository members;
    private final SwipeRepository swipes;
    private final RoomService roomService;
    private final Clock clock;

    public SwipeService(RoomRepository rooms, RoomMemberRepository members, SwipeRepository swipes,
            RoomService roomService, Clock clock) {
        this.rooms = rooms;
        this.members = members;
        this.swipes = swipes;
        this.roomService = roomService;
        this.clock = clock;
    }

    /**
     * Records one swipe and returns the room state after it. Repeating a swipe the member already
     * made (same dish) changes nothing and returns the current state, even if the room has closed
     * since; the first decision on a dish is the one that counts.
     */
    @Transactional
    public RoomResponse swipe(String code, String memberToken, long dishId, boolean liked) {
        Room room = rooms.findByCodeForUpdate(code).orElseThrow(() -> new RoomNotFoundException(code));
        RoomMember member = members.findBySessionToken(memberToken)
                .filter(m -> m.getRoom().getId().equals(room.getId()))
                .orElseThrow(() -> new NotAMemberException(code));

        if (swipes.existsByRoomIdAndMemberIdAndDishId(room.getId(), member.getId(), dishId)) {
            return roomService.getRoom(code);
        }
        Instant now = clock.instant();
        if (room.getStatus() != RoomStatus.OPEN) {
            throw new RoomClosedException(room.getStatus());
        }
        if (now.isAfter(room.getExpiresAt())) {
            throw new RoomExpiredException();
        }
        List<DishResponse> deck = roomService.deckOf(room);
        if (deck.stream().noneMatch(card -> card.id() == dishId)) {
            throw new DishNotInDeckException(dishId);
        }

        swipes.insertIfAbsent(room.getId(), member.getId(), dishId, liked, now);

        boolean matched = liked && isLikedByEveryone(room, dishId) && rooms.markMatched(room.getId(), dishId) == 1;
        if (!matched && swipes.countByMemberId(member.getId()) >= deck.size()) {
            members.markFinished(member.getId(), now);
            if (members.countUnfinished(room.getId()) == 0) {
                rooms.markExhausted(room.getId());
            }
        }
        return roomService.getRoom(code);
    }

    private boolean isLikedByEveryone(Room room, long dishId) {
        long memberCount = members.findByRoomOrderByIdAsc(room).size();
        return swipes.countByRoomIdAndDishIdAndLikedTrue(room.getId(), dishId) == memberCount;
    }
}
