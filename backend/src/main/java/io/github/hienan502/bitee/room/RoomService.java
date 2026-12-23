package io.github.hienan502.bitee.room;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.random.RandomGenerator;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.hienan502.bitee.dish.DishResponse;
import io.github.hienan502.bitee.dish.DishService;

@Service
public class RoomService {

    static final Duration LIFETIME = Duration.ofHours(2);
    /** Name of the only member of a solo room when none is given; never shown in solo play. */
    static final String DEFAULT_DISPLAY_NAME = "Bạn";
    private static final int MAX_CODE_ATTEMPTS = 10;

    private final RoomRepository rooms;
    private final RoomMemberRepository members;
    private final DishService dishService;
    private final RoomCodeGenerator codes;
    private final Clock clock;
    private final RandomGenerator seeds = RandomGenerator.getDefault();

    public RoomService(RoomRepository rooms, RoomMemberRepository members, DishService dishService,
            RoomCodeGenerator codes, Clock clock) {
        this.rooms = rooms;
        this.members = members;
        this.dishService = dishService;
        this.codes = codes;
        this.clock = clock;
    }

    /**
     * Creates a solo room with its only member.
     *
     * @throws io.github.hienan502.bitee.dish.UnknownTagException if a filter tag does not exist
     * @throws NoDishesException if no active dish matches the filters
     */
    @Transactional
    public CreateRoomResponse createSoloRoom(String displayName, RoomFilters filters) {
        RoomFilters normalized = filters == null ? RoomFilters.NONE : filters;
        long seed = seeds.nextLong();
        List<DishResponse> deck = Deck.build(matchingDishes(normalized), seed);
        if (deck.isEmpty()) {
            throw new NoDishesException();
        }

        Instant now = clock.instant();
        Room room = rooms.save(new Room(uniqueCode(), normalized, seed, now, now.plus(LIFETIME)));
        String name = displayName == null || displayName.isBlank() ? DEFAULT_DISPLAY_NAME : displayName.strip();
        RoomMember member = members.save(new RoomMember(room, name, UUID.randomUUID().toString(), now));

        return new CreateRoomResponse(room.getCode(), member.getId(), member.getSessionToken(),
                toResponse(room, deck.size()));
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoom(String code) {
        Room room = findRoom(code);
        return toResponse(room, deckOf(room).size());
    }

    /** The room's cards in the order every member sees them. */
    @Transactional(readOnly = true)
    public List<DishResponse> getDeck(String code) {
        return deckOf(findRoom(code));
    }

    private Room findRoom(String code) {
        return rooms.findByCode(code).orElseThrow(() -> new RoomNotFoundException(code));
    }

    /**
     * Recomputed from the stored filters and seed on each call (SPEC §3). Dish data only changes
     * through migrations, i.e. on deploy, so a room's deck is stable for its 2-hour lifetime.
     */
    private List<DishResponse> deckOf(Room room) {
        return Deck.build(matchingDishes(room.getFilters()), room.getShuffleSeed());
    }

    private List<DishResponse> matchingDishes(RoomFilters filters) {
        return dishService.findDishes(filters.tags(), filters.regions());
    }

    private String uniqueCode() {
        for (int i = 0; i < MAX_CODE_ATTEMPTS; i++) {
            String code = codes.next();
            if (!rooms.existsByCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not find a free room code");
    }

    private RoomResponse toResponse(Room room, int deckSize) {
        List<RoomResponse.MemberResponse> memberList = members.findByRoomOrderByIdAsc(room).stream()
                .map(RoomResponse.MemberResponse::from)
                .toList();
        return new RoomResponse(room.getCode(), room.getStatus(), room.getFilters(), deckSize, memberList,
                room.getCreatedAt(), room.getExpiresAt());
    }
}
