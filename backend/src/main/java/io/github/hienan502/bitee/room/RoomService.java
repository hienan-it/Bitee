package io.github.hienan502.bitee.room;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Function;
import java.util.stream.Collectors;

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
        // ThreadLocalRandom is in java.base; RandomGenerator.getDefault() needs the jdk.random
        // module, which the JRE runtime image does not ship.
        long seed = ThreadLocalRandom.current().nextLong();
        List<DishResponse> deck = Deck.build(matchingDishes(normalized), seed);
        if (deck.isEmpty()) {
            throw new NoDishesException();
        }

        Instant now = clock.instant();
        Room room = rooms.save(new Room(uniqueCode(), normalized, seed, now, now.plus(LIFETIME)));
        String name = displayName == null || displayName.isBlank() ? DEFAULT_DISPLAY_NAME : displayName.strip();
        RoomMember member = members.save(new RoomMember(room, name, UUID.randomUUID().toString(), now));

        return new CreateRoomResponse(room.getCode(), member.getId(), member.getSessionToken(),
                toResponse(room, deck));
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoom(String code) {
        Room room = findRoom(code);
        return toResponse(room, deckOf(room));
    }

    /** The room's cards in the order every member sees them. */
    @Transactional(readOnly = true)
    public List<DishResponse> getDeck(String code) {
        return deckOf(findRoom(code));
    }

    /**
     * Recomputed from the stored filters and seed on each call (SPEC §3, ADR 006). Dish data only
     * changes through migrations, i.e. on deploy, so a room's deck is stable for its lifetime.
     */
    public List<DishResponse> deckOf(Room room) {
        return Deck.build(matchingDishes(room.getFilters()), room.getShuffleSeed());
    }

    private Room findRoom(String code) {
        return rooms.findByCode(code).orElseThrow(() -> new RoomNotFoundException(code));
    }

    private List<DishResponse> matchingDishes(RoomFilters filters) {
        return dishService.findEatOutDishes(filters.tags(), filters.regions());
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

    private RoomResponse toResponse(Room room, List<DishResponse> deck) {
        Map<Long, Long> swipes = rooms.countSwipesPerMember(room.getId()).stream()
                .collect(Collectors.toMap(RoomRepository.MemberSwipes::getMemberId,
                        RoomRepository.MemberSwipes::getSwipes));
        List<RoomResponse.MemberResponse> memberList = members.findByRoomOrderByIdAsc(room).stream()
                .map(m -> new RoomResponse.MemberResponse(m.getId(), m.getDisplayName(),
                        swipes.getOrDefault(m.getId(), 0L).intValue(), m.getFinishedAt() != null))
                .toList();

        // Liked dishes are always deck cards; the Match may come from an earlier basket (ADR 014).
        Map<Long, DishResponse> cards = deck.stream()
                .collect(Collectors.toMap(DishResponse::id, Function.identity()));
        DishResponse matched = room.getMatchedDishId() == null ? null
                : dishService.getDish(room.getMatchedDishId());
        List<RoomResponse.RankedDish> top3 = room.getStatus() != RoomStatus.EXHAUSTED ? List.of()
                : rooms.findTopLiked(room.getId()).stream()
                        .map(d -> new RoomResponse.RankedDish(cards.get(d.getDishId()), (int) d.getLikes()))
                        .toList();

        return new RoomResponse(room.getCode(), room.getStatus(), room.getFilters(), deck.size(), memberList,
                matched, top3, room.getCreatedAt(), room.getExpiresAt());
    }
}
