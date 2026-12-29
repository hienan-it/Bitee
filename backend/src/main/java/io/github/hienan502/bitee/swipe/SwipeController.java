package io.github.hienan502.bitee.swipe;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import io.github.hienan502.bitee.room.RoomResponse;
import jakarta.validation.Valid;

@RestController
public class SwipeController {

    static final String MEMBER_TOKEN_HEADER = "X-Member-Token";

    private final SwipeService swipeService;

    public SwipeController(SwipeService swipeService) {
        this.swipeService = swipeService;
    }

    /** Records a swipe and returns the room state after it (status, progress, top 3). */
    @PostMapping("/api/v1/rooms/{code}/swipes")
    public RoomResponse swipe(
            @PathVariable String code,
            @RequestHeader(MEMBER_TOKEN_HEADER) String memberToken,
            @Valid @RequestBody SwipeRequest request) {
        return swipeService.swipe(code, memberToken, request.dishId(), request.liked());
    }

    /** Chooses the dish to eat: it becomes the room's Match. */
    @PostMapping("/api/v1/rooms/{code}/pick")
    public RoomResponse pick(
            @PathVariable String code,
            @RequestHeader(MEMBER_TOKEN_HEADER) String memberToken,
            @Valid @RequestBody PickRequest request) {
        return swipeService.pick(code, memberToken, request.dishId());
    }
}
