package io.github.hienan502.bitee.swipe;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;
import io.github.hienan502.bitee.room.RoomStatus;

/** A new swipe or choice in a room that already matched, ran out of cards or expired. */
public class RoomClosedException extends ApiException {

    public RoomClosedException(RoomStatus status) {
        super(HttpStatus.CONFLICT, "ROOM_CLOSED", "Room is " + status + " and takes no more decisions");
    }
}
