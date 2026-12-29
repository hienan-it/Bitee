package io.github.hienan502.bitee.swipe;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.hienan502.bitee.dish.DishResponse;
import io.github.hienan502.bitee.dish.DishService;
import io.github.hienan502.bitee.room.Room;
import io.github.hienan502.bitee.room.RoomMember;
import io.github.hienan502.bitee.room.RoomMemberRepository;
import io.github.hienan502.bitee.room.RoomNotFoundException;
import io.github.hienan502.bitee.room.RoomRepository;
import io.github.hienan502.bitee.room.RoomResponse;
import io.github.hienan502.bitee.room.RoomService;
import io.github.hienan502.bitee.room.RoomStatus;

/**
 * Records swipes and the final choice, and moves the room to its result (SPEC §4, ADR 007, 014).
 * Each call is one transaction holding the room's row lock, so swipes and choices in the same
 * room cannot interleave.
 */
@Service
public class SwipeService {

    private final RoomRepository rooms;
    private final RoomMemberRepository members;
    private final SwipeRepository swipes;
    private final RoomService roomService;
    private final DishService dishService;
    private final Clock clock;

    public SwipeService(RoomRepository rooms, RoomMemberRepository members, SwipeRepository swipes,
            RoomService roomService, DishService dishService, Clock clock) {
        this.rooms = rooms;
        this.members = members;
        this.swipes = swipes;
        this.roomService = roomService;
        this.dishService = dishService;
        this.clock = clock;
    }

    /**
     * Records one swipe and returns the room state after it. Repeating a swipe the member already
     * made (same dish) changes nothing and returns the current state, even if the room has closed
     * since; the first decision on a dish is the one that counts. A like means "consider": only
     * {@link #pick} makes a Match.
     */
    @Transactional
    public RoomResponse swipe(String code, String memberToken, long dishId, boolean liked) {
        Room room = lockRoom(code);
        RoomMember member = requireMember(room, memberToken);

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

        if (swipes.countByMemberId(member.getId()) >= deck.size()) {
            members.markFinished(member.getId(), now);
            if (members.countUnfinished(room.getId()) == 0) {
                rooms.markExhausted(room.getId());
            }
        }
        return roomService.getRoom(code);
    }

    /**
     * Makes the dish the room's Match and returns the room state after it. Any active dish can be
     * chosen, not only a card of this deck, because it may come from an earlier basket (ADR 014).
     * Also possible once the deck ran out. Repeating the same choice returns the current state;
     * choosing another dish afterwards is refused.
     */
    @Transactional
    public RoomResponse pick(String code, String memberToken, long dishId) {
        Room room = lockRoom(code);
        requireMember(room, memberToken);

        if (room.getStatus() == RoomStatus.MATCHED && room.getMatchedDishId() == dishId) {
            return roomService.getRoom(code);
        }
        if (room.getStatus() != RoomStatus.OPEN && room.getStatus() != RoomStatus.EXHAUSTED) {
            throw new RoomClosedException(room.getStatus());
        }
        if (clock.instant().isAfter(room.getExpiresAt())) {
            throw new RoomExpiredException();
        }
        dishService.requireActive(dishId);

        if (rooms.markMatched(room.getId(), dishId) != 1) {
            throw new IllegalStateException("Room " + code + " changed while its row was locked");
        }
        return roomService.getRoom(code);
    }

    private Room lockRoom(String code) {
        return rooms.findByCodeForUpdate(code).orElseThrow(() -> new RoomNotFoundException(code));
    }

    private RoomMember requireMember(Room room, String memberToken) {
        return members.findBySessionToken(memberToken)
                .filter(m -> m.getRoom().getId().equals(room.getId()))
                .orElseThrow(() -> new NotAMemberException(room.getCode()));
    }
}
