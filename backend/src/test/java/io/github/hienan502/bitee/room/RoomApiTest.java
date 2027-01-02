package io.github.hienan502.bitee.room;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

import io.github.hienan502.bitee.AbstractIntegrationTest;

/** {@code POST /rooms}, {@code GET /rooms/{code}} and {@code GET /rooms/{code}/deck} against the seeded catalogue. */
class RoomApiTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void createsASoloRoomWithItsOnlyMember() throws Exception {
        create("""
                { "displayName": "  An  ", "solo": true }
                """)
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", matchesPattern("/api/v1/rooms/[A-HJ-NP-Z2-9]{6}")))
                .andExpect(jsonPath("$.code").value(matchesPattern("[A-HJ-NP-Z2-9]{6}")))
                .andExpect(jsonPath("$.memberToken").value(matchesPattern("[0-9a-f-]{36}")))
                .andExpect(jsonPath("$.memberId").isNumber())
                .andExpect(jsonPath("$.room.status").value("OPEN"))
                .andExpect(jsonPath("$.room.deckSize").value(Math.min(activeDishes(), Deck.MAX_CARDS)))
                .andExpect(jsonPath("$.room.members", hasSize(1)))
                .andExpect(jsonPath("$.room.members[0].displayName").value("An"))
                .andExpect(jsonPath("$.room.members[0].finished").value(false));
    }

    @Test
    void roomExpiresTwoHoursAfterCreation() throws Exception {
        String body = create("{ \"solo\": true }").andReturn().getResponse().getContentAsString();

        Instant createdAt = Instant.parse(JsonPath.read(body, "$.room.createdAt"));
        Instant expiresAt = Instant.parse(JsonPath.read(body, "$.room.expiresAt"));
        assertThat(Duration.between(createdAt, expiresAt)).isEqualTo(Duration.ofHours(2));
    }

    @Test
    void defaultsTheDisplayNameAndFilters() throws Exception {
        create("{ \"solo\": true }")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.room.members[0].displayName").value("Bạn"))
                .andExpect(jsonPath("$.room.filters.tags", hasSize(0)))
                .andExpect(jsonPath("$.room.filters.regions", hasSize(0)));
    }

    @Test
    void roomStateIsReadableByCodeWithNormalisedFilters() throws Exception {
        long cay = tagId("Cay");
        long chua = tagId("Chua");
        String code = createdCode("""
                { "solo": true, "filters": { "tags": [%d, %d, %d], "regions": ["SOUTH", "CENTRAL"] } }
                """.formatted(chua, cay, chua));

        mvc.perform(get("/api/v1/rooms/{code}", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(code))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.filters.tags[*]", contains((int) Math.min(cay, chua), (int) Math.max(cay, chua))))
                .andExpect(jsonPath("$.filters.regions[*]", contains("CENTRAL", "SOUTH")))
                .andExpect(jsonPath("$.deckSize").value(jdbc.queryForObject("""
                        SELECT count(*) FROM dish d
                        WHERE d.is_active AND d.eat_out AND d.region IN ('SOUTH', 'CENTRAL')
                          AND EXISTS (SELECT 1 FROM dish_tag dt WHERE dt.dish_id = d.id AND dt.tag_id IN (?, ?))
                        """, Integer.class, cay, chua)))
                .andExpect(jsonPath("$.members", hasSize(1)));
    }

    @Test
    void deckLeavesOutDishesThatAreOnlyCookedAtHome() throws Exception {
        long monNuoc = tagId("Món nước");
        String code = createdCode("""
                { "solo": true, "filters": { "tags": [%d], "regions": ["NATIONWIDE"] } }
                """.formatted(monNuoc));

        mvc.perform(get("/api/v1/rooms/{code}/deck", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", not(hasItem("Canh ngao rau ngót"))));
        mvc.perform(get("/api/v1/dishes").param("tags", String.valueOf(monNuoc)).param("region", "NATIONWIDE"))
                .andExpect(jsonPath("$[*].name", hasItem("Canh ngao rau ngót")));
    }

    @Test
    void deckHoldsExactlyTheFilteredDishesInAStableOrder() throws Exception {
        long monNuoc = tagId("Món nước");
        String code = createdCode("""
                { "solo": true, "filters": { "tags": [%d] } }
                """.formatted(monNuoc));

        String first = mvc.perform(get("/api/v1/rooms/{code}/deck", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder(dishNamesWithTag("Món nước").toArray())))
                .andReturn().getResponse().getContentAsString();
        String second = mvc.perform(get("/api/v1/rooms/{code}/deck", code))
                .andReturn().getResponse().getContentAsString();

        assertThat(second).isEqualTo(first);
    }

    @Test
    void deckFollowsTheStoredSeed() throws Exception {
        String code = createdCode("{ \"solo\": true }");
        long seed = jdbc.queryForObject("SELECT shuffle_seed FROM room WHERE code = ?", Long.class, code);
        List<Long> idsInIdOrder = jdbc.queryForList(
                "SELECT id FROM dish WHERE is_active AND eat_out ORDER BY id", Long.class);

        String deck = mvc.perform(get("/api/v1/rooms/{code}/deck", code))
                .andReturn().getResponse().getContentAsString();

        List<Number> ids = JsonPath.read(deck, "$[*].id");
        assertThat(ids.stream().map(Number::longValue).toList())
                .isEqualTo(Deck.build(idsInIdOrder, seed));
    }

    @Test
    void filtersMatchingNoDishAreRejected() throws Exception {
        // "Cay" dishes are CENTRAL and SOUTH only in the seed.
        create("""
                { "solo": true, "filters": { "tags": [%d], "regions": ["NORTH"] } }
                """.formatted(tagId("Cay")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("NO_DISHES"));
    }

    @Test
    void unknownFilterTagIsRejected() throws Exception {
        create("{ \"solo\": true, \"filters\": { \"tags\": [999999] } }")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNKNOWN_TAG"));
    }

    @Test
    void groupRoomsAreNotSupportedYet() throws Exception {
        create("{ \"solo\": false }")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.message").value("solo: only solo rooms are supported for now"));
    }

    @Test
    void soloIsRequired() throws Exception {
        create("{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.message").value("solo: must not be null"));
    }

    @Test
    void malformedBodyIsAnInvalidParameter() throws Exception {
        create("{ \"solo\": true, \"filters\": { \"regions\": [\"MARS\"] } }")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }

    @Test
    void unknownRoomIsNotFound() throws Exception {
        mvc.perform(get("/api/v1/rooms/{code}", "NOPE00"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
        mvc.perform(get("/api/v1/rooms/{code}/deck", "NOPE00"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ROOM_NOT_FOUND"));
    }

    private ResultActions create(String json) throws Exception {
        return mvc.perform(post("/api/v1/rooms").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String createdCode(String json) throws Exception {
        String body = create(json).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.code");
    }

    private int activeDishes() {
        return jdbc.queryForObject("SELECT count(*) FROM dish WHERE is_active AND eat_out", Integer.class);
    }

    private long tagId(String name) {
        return jdbc.queryForObject("SELECT id FROM tag WHERE name = ?", Long.class, name);
    }

    private List<String> dishNamesWithTag(String tagName) {
        return jdbc.queryForList("""
                SELECT d.name FROM dish d
                JOIN dish_tag dt ON dt.dish_id = d.id JOIN tag t ON t.id = dt.tag_id
                WHERE d.is_active AND d.eat_out AND t.name = ?
                """, String.class, tagName);
    }
}
