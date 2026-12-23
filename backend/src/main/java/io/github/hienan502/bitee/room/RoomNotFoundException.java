package io.github.hienan502.bitee.room;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

public class RoomNotFoundException extends ApiException {

    public RoomNotFoundException(String code) {
        super(HttpStatus.NOT_FOUND, "ROOM_NOT_FOUND", "No room with code " + code);
    }
}
