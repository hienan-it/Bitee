package io.github.hienan502.bitee.dish;

import java.util.Collection;

import org.springframework.http.HttpStatus;

import io.github.hienan502.bitee.common.ApiException;

public class UnknownTagException extends ApiException {

    public UnknownTagException(Collection<Long> unknownIds) {
        super(HttpStatus.BAD_REQUEST, "UNKNOWN_TAG", "Unknown tag id(s): " + unknownIds);
    }
}
