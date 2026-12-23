package io.github.hienan502.bitee.room;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.hienan502.bitee.dish.DishResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @PostMapping
    public ResponseEntity<CreateRoomResponse> createRoom(@Valid @RequestBody CreateRoomRequest request) {
        CreateRoomResponse created = roomService.createSoloRoom(request.displayName(), request.filters());
        return ResponseEntity.created(URI.create("/api/v1/rooms/" + created.code())).body(created);
    }

    @GetMapping("/{code}")
    public RoomResponse getRoom(@PathVariable String code) {
        return roomService.getRoom(code);
    }

    @GetMapping("/{code}/deck")
    public List<DishResponse> getDeck(@PathVariable String code) {
        return roomService.getDeck(code);
    }
}
