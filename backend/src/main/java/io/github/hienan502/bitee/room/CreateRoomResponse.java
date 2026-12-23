package io.github.hienan502.bitee.room;

/** Returned once, on creation: the token is the member's only credential (send as {@code X-Member-Token}). */
public record CreateRoomResponse(String code, long memberId, String memberToken, RoomResponse room) {
}
