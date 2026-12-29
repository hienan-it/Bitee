package io.github.hienan502.bitee;

import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Per-IP rate limit on room creation and swipes (ADR 013). Runs in its own context with small
 * limits; every test uses its own client address, so the tests do not share buckets.
 */
@SpringBootTest(properties = {
        "bitee.rate-limit.rooms-per-minute=2",
        "bitee.rate-limit.swipes-per-minute=3"})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class RateLimitApiTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void roomCreationOverTheLimitIsRefusedWith429() throws Exception {
        createRoom("203.0.113.1").andExpect(status().isCreated());
        createRoom("203.0.113.1").andExpect(status().isCreated());

        createRoom("203.0.113.1")
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("[1-9][0-9]*")))
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void anotherClientIsNotAffected() throws Exception {
        createRoom("203.0.113.2");
        createRoom("203.0.113.2");
        createRoom("203.0.113.2").andExpect(status().isTooManyRequests());

        createRoom("203.0.113.3").andExpect(status().isCreated());
    }

    @Test
    void readsAreNotLimited() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(get("/api/v1/tags").with(from("203.0.113.4"))).andExpect(status().isOk());
        }
    }

    @Test
    void swipesHaveTheirOwnLimit() throws Exception {
        String body = createRoom("203.0.113.5").andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(body, "$.code");
        String token = JsonPath.read(body, "$.memberToken");
        String deck = mvc.perform(get("/api/v1/rooms/{code}/deck", code)).andReturn().getResponse().getContentAsString();
        int dishId = JsonPath.read(deck, "$[0].id");

        // A repeated swipe is idempotent, but each request still counts against the limit.
        for (int i = 0; i < 3; i++) {
            swipe("203.0.113.5", code, token, dishId).andExpect(status().isOk());
        }
        swipe("203.0.113.5", code, token, dishId)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
        // Choosing shares the swipe limit.
        mvc.perform(post("/api/v1/rooms/{code}/pick", code).with(from("203.0.113.5"))
                        .header("X-Member-Token", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"dishId\": %d }".formatted(dishId)))
                .andExpect(status().isTooManyRequests());
    }

    private ResultActions createRoom(String ip) throws Exception {
        return mvc.perform(post("/api/v1/rooms").with(from(ip))
                .contentType(MediaType.APPLICATION_JSON).content("{ \"solo\": true }"));
    }

    private ResultActions swipe(String ip, String code, String token, int dishId) throws Exception {
        return mvc.perform(post("/api/v1/rooms/{code}/swipes", code).with(from(ip))
                .header("X-Member-Token", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ \"dishId\": %d, \"liked\": false }".formatted(dishId)));
    }

    private static RequestPostProcessor from(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }
}
