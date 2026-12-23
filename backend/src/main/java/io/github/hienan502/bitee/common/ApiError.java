package io.github.hienan502.bitee.common;

/** Error body of every failed API call: a stable machine-readable code and a human message. */
public record ApiError(String code, String message) {
}
