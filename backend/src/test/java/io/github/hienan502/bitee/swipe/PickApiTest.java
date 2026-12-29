package io.github.hienan502.bitee.swipe;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import io.github.hienan502.bitee.AbstractIntegrationTest;
import io.github.hienan502.bitee.dish.DishResponse;
import io.github.hienan502.bitee.dish.Region;
import io.github.hienan502.bitee.room.CreateRoomResponse;
import io.github.hienan502.bitee.room.RoomFilters;
import io.github.hienan502.bitee.room.RoomService;

/** {@code POST /rooms/{code}/pick}: the chosen dish is the Match (SPEC §4, ADR 014). */
class PickApiTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RoomService roomService;

    @Autowired
    private SwipeService swipeService;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void chosenDishIsTheMatch() throws Exception {
        CreateRoomResponse room = createRoom();
        long dish = deck(room).get(3);

        pick(room, dish)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MATCHED"))
                .andExpect(jsonPath("$.matchedDish.id").value(dish))
                .andExpect(jsonPath("$.matchedDish.name").isString())
                .andExpect(jsonPath("$.top3", hasSize(0)));

        mvc.perform(get("/api/v1/rooms/{code}", room.code()))
                .andExpect(jsonPath("$.status").value("MATCHED"))
                .andExpect(jsonPath("$.matchedDish.id").value(dish));
    }

    @Test
    void repeatingTheChoiceReturnsTheSameMatch() throws Exception {
        CreateRoomResponse room = createRoom();
        long dish = deck(room).getFirst();
        pick(room, dish);

        pick(room, dish)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchedDish.id").value(dish));
    }

    @Test
    void anotherDishAfterTheMatchIsRejected() throws Exception {
        CreateRoomResponse room = createRoom();
        List<Long> deck = deck(room);
        pick(room, deck.get(0));

        pick(room, deck.get(1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ROOM_CLOSED"));
        mvc.perform(get("/api/v1/rooms/{code}", room.code()))
                .andExpect(jsonPath("$.matchedDish.id").value(deck.get(0)));
    }

    @Test
    void dishCanBeChosenAfterTheDeckRanOut() throws Exception {
        CreateRoomResponse room = createRoom();
        List<Long> deck = deck(room);
        deck.forEach(dish -> swipeService.swipe(room.code(), room.memberToken(), dish, dish.equals(deck.get(2))));
        mvc.perform(get("/api/v1/rooms/{code}", room.code())).andExpect(jsonPath("$.status").value("EXHAUSTED"));

        pick(room, deck.get(2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MATCHED"))
                .andExpect(jsonPath("$.matchedDish.id").value(deck.get(2)));
    }

    /** A dish kept in an earlier basket need not be in this room's deck. */
    @Test
    void dishOutsideTheDeckCanBeChosen() throws Exception {
        CreateRoomResponse room = roomService.createSoloRoom(null,
                new RoomFilters(List.of(), List.of(Region.CENTRAL)));
        long northernDish = jdbc.queryForObject(
                "SELECT id FROM dish WHERE region = 'NORTH' AND is_active ORDER BY id LIMIT 1", Long.class);

        pick(room, northernDish)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchedDish.id").value(northernDish));
    }

    @Test
    void unknownOrInactiveDishIsRejected() throws Exception {
        CreateRoomResponse room = createRoom();
        long inactive = jdbc.queryForObject("""
                INSERT INTO dish (name, description, image_url, region, price_level, is_active)
                VALUES ('Retired test dish', 'x', '/images/x.jpg', 'NORTH', 1, false) RETURNING id
                """, Long.class);
        try {
            for (long dish : new long[] {inactive, 999_999L}) {
                pick(room, dish)
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.code").value("UNKNOWN_DISH"));
            }
            mvc.perform(get("/api/v1/rooms/{code}", room.code())).andExpect(jsonPath("$.status").value("OPEN"));
        } finally {
            jdbc.update("DELETE FROM dish WHERE id = ?", inactive);
        }
    }

    @Test
    void choiceAfterExpiryIsRejected() throws Exception {
        CreateRoomResponse room = createRoom();
        jdbc.update("UPDATE room SET expires_at = now() - interval '1 minute' WHERE code = ?", room.code());

        pick(room, deck(room).getFirst())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ROOM_EXPIRED"));
    }

    @Test
    void tokenRoomAndBodyAreChecked() throws Exception {
        CreateRoomResponse room = createRoom();
        CreateRoomResponse other = createRoom();
        long dish = deck(room).getFirst();

        pick(room.code(), other.memberToken(), "{ \"dishId\": %d }".formatted(dish))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        pick("NOPE00", room.memberToken(), "{ \"dishId\": %d }".formatted(dish))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
        pick(room.code(), room.memberToken(), "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }

    private CreateRoomResponse createRoom() {
        return roomService.createSoloRoom(null, RoomFilters.NONE);
    }

    private List<Long> deck(CreateRoomResponse room) {
        return roomService.getDeck(room.code()).stream().map(DishResponse::id).toList();
    }

    private ResultActions pick(CreateRoomResponse room, long dishId) throws Exception {
        return pick(room.code(), room.memberToken(), "{ \"dishId\": %d }".formatted(dishId));
    }

    private ResultActions pick(String code, String token, String body) throws Exception {
        return mvc.perform(post("/api/v1/rooms/{code}/pick", code)
                .header("X-Member-Token", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
