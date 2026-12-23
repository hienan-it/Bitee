package io.github.hienan502.bitee.swipe;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

/** A new swipe after {@code room.expires_at}, before the expiry job (P3-5) has marked the room. */
public class RoomExpiredException extends ApiException {

    public RoomExpiredException() {
        super(HttpStatus.CONFLICT, "ROOM_EXPIRED", "Room has expired");
    }
}
