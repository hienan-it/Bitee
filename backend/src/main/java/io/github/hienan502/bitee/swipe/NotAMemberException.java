package io.github.hienan502.bitee.swipe;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

/** The {@code X-Member-Token} is unknown or belongs to another room. */
public class NotAMemberException extends ApiException {

    public NotAMemberException(String roomCode) {
        super(HttpStatus.FORBIDDEN, "NOT_A_MEMBER", "Member token is not valid for room " + roomCode);
    }
}
