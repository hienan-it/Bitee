package io.github.hienan502.bitee.swipe;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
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

import com.jayway.jsonpath.JsonPath;

import io.github.hienan502.bitee.AbstractIntegrationTest;

/** {@code POST /rooms/{code}/swipes} for solo rooms: progress, exhaust, idempotency and errors. */
class SwipeApiTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void likeKeepsTheRoomOpen() throws Exception {
        SoloRoom room = createRoom();

        swipe(room, room.deck.get(0), false).andExpect(jsonPath("$.status").value("OPEN"));
        swipe(room, room.deck.get(1), true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.matchedDish").value(nullValue()))
                .andExpect(jsonPath("$.members[0].swipedCount").value(2));
        swipe(room, room.deck.get(2), true).andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    void skippingTheWholeDeckExhaustsTheRoomWithAnEmptyTop3() throws Exception {
        SoloRoom room = createRoom();

        for (int i = 0; i < room.deck.size() - 1; i++) {
            swipe(room, room.deck.get(i), false).andExpect(jsonPath("$.status").value("OPEN"));
        }
        swipe(room, room.deck.getLast(), false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EXHAUSTED"))
                .andExpect(jsonPath("$.matchedDish").value(nullValue()))
                .andExpect(jsonPath("$.top3", hasSize(0)))
                .andExpect(jsonPath("$.members[0].swipedCount").value(room.deck.size()))
                .andExpect(jsonPath("$.members[0].finished").value(true));
    }

    @Test
    void duplicateSwipeIsIdempotentAndTheFirstDecisionCounts() throws Exception {
        SoloRoom room = createRoom();
        long dish = room.deck.get(0);

        swipe(room, dish, false).andExpect(status().isOk());
        swipe(room, dish, false).andExpect(status().isOk());
        swipe(room, dish, true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.members[0].swipedCount").value(1));

        assertThat(swipeRows(room.code)).isEqualTo(1);
    }

    @Test
    void repeatingASwipeAfterTheMatchStillSucceeds() throws Exception {
        SoloRoom room = createRoom();
        swipe(room, room.deck.get(0), true);
        pick(room, room.deck.get(0));

        swipe(room, room.deck.get(0), true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MATCHED"));
    }

    @Test
    void newSwipeAfterTheMatchIsRejected() throws Exception {
        SoloRoom room = createRoom();
        pick(room, room.deck.get(0));

        swipe(room, room.deck.get(1), true)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ROOM_CLOSED"));
    }

    @Test
    void swipeAfterExpiryIsRejected() throws Exception {
        SoloRoom room = createRoom();
        jdbc.update("UPDATE room SET expires_at = now() - interval '1 minute' WHERE code = ?", room.code);

        swipe(room, room.deck.get(0), true)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ROOM_EXPIRED"));
    }

    @Test
    void dishOutsideTheDeckIsRejected() throws Exception {
        SoloRoom room = createRoom("{ \"solo\": true, \"filters\": { \"regions\": [\"CENTRAL\"] } }");
        long northernDish = jdbc.queryForObject(
                "SELECT id FROM dish WHERE region = 'NORTH' ORDER BY id LIMIT 1", Long.class);

        swipe(room, northernDish, true)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DISH_NOT_IN_DECK"));
    }

    @Test
    void tokenOfAnotherRoomIsRejected() throws Exception {
        SoloRoom room = createRoom();
        SoloRoom other = createRoom();

        swipe(room.code, other.token, room.deck.get(0), true)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        swipe(room.code, "not-a-token", room.deck.get(0), true)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
    }

    @Test
    void missingTokenOrFieldsAreInvalidParameters() throws Exception {
        SoloRoom room = createRoom();

        mvc.perform(post("/api/v1/rooms/{code}/swipes", room.code)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"dishId\": %d, \"liked\": true }".formatted(room.deck.get(0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
        mvc.perform(post("/api/v1/rooms/{code}/swipes", room.code)
                        .header("X-Member-Token", room.token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"dishId\": %d }".formatted(room.deck.get(0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.message").value("liked: must not be null"));
    }

    @Test
    void unknownRoomIsNotFound() throws Exception {
        swipe("NOPE00", "whatever", 1L, true)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
    }

    /**
     * Ranking needs several members, which the API cannot create yet, so the swipes are written
     * directly: extra members, then likes, then the status.
     */
    @Test
    void top3RanksByLikesThenEarliestFirstLike() throws Exception {
        SoloRoom room = createRoom();
        long roomId = jdbc.queryForObject("SELECT id FROM room WHERE code = ?", Long.class, room.code);
        long a = jdbc.queryForObject("SELECT id FROM room_member WHERE room_id = ?", Long.class, roomId);
        long b = addMember(roomId, "b");
        long c = addMember(roomId, "c");
        long d1 = room.deck.get(0), d2 = room.deck.get(1), d3 = room.deck.get(2), d4 = room.deck.get(3);
        // d2 is liked first, so it ranks above d3 with the same count; d4 is skipped only.
        like(roomId, a, d2);
        like(roomId, a, d3);
        like(roomId, a, d1);
        like(roomId, b, d1);
        like(roomId, c, d1);
        like(roomId, b, d3);
        like(roomId, c, d2);
        jdbc.update("INSERT INTO swipe (room_id, member_id, dish_id, liked) VALUES (?, ?, ?, false)", roomId, a, d4);
        jdbc.update("UPDATE room SET status = 'EXHAUSTED' WHERE id = ?", roomId);

        mvc.perform(get("/api/v1/rooms/{code}", room.code))
                .andExpect(jsonPath("$.top3[*].dish.id", contains((int) d1, (int) d2, (int) d3)))
                .andExpect(jsonPath("$.top3[*].likes", contains(3, 2, 2)));
    }

    private void pick(SoloRoom room, long dishId) throws Exception {
        mvc.perform(post("/api/v1/rooms/{code}/pick", room.code)
                        .header("X-Member-Token", room.token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"dishId\": %d }".formatted(dishId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MATCHED"));
    }

    private void like(long roomId, long memberId, long dishId) {
        jdbc.update("INSERT INTO swipe (room_id, member_id, dish_id, liked) VALUES (?, ?, ?, true)",
                roomId, memberId, dishId);
    }

    private long addMember(long roomId, String name) {
        return jdbc.queryForObject("""
                INSERT INTO room_member (room_id, display_name, session_token)
                VALUES (?, ?, gen_random_uuid()::text) RETURNING id
                """, Long.class, roomId, name);
    }

    private int swipeRows(String code) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM swipe s JOIN room r ON r.id = s.room_id WHERE r.code = ?", Integer.class, code);
    }

    private ResultActions swipe(SoloRoom room, long dishId, boolean liked) throws Exception {
        return swipe(room.code, room.token, dishId, liked);
    }

    private ResultActions swipe(String code, String token, long dishId, boolean liked) throws Exception {
        return mvc.perform(post("/api/v1/rooms/{code}/swipes", code)
                .header("X-Member-Token", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ \"dishId\": %d, \"liked\": %b }".formatted(dishId, liked)));
    }

    private SoloRoom createRoom() throws Exception {
        return createRoom("{ \"solo\": true }");
    }

    private SoloRoom createRoom(String json) throws Exception {
        String created = mvc.perform(post("/api/v1/rooms").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(created, "$.code");
        String deck = mvc.perform(get("/api/v1/rooms/{code}/deck", code))
                .andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(deck, "$[*].id");
        return new SoloRoom(code, JsonPath.read(created, "$.memberToken"),
                ids.stream().map(Number::longValue).toList());
    }

    private record SoloRoom(String code, String token, List<Long> deck) {
    }
}
