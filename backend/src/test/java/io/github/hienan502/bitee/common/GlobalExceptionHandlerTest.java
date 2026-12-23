package io.github.hienan502.bitee.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void unexpectedExceptionIsAnInternalErrorWithoutDetails() {
        ResponseEntity<ApiError> response = handler.handleOther(new IllegalStateException("db password is hunter2"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody())
                .isEqualTo(new ApiError("INTERNAL_ERROR", "Unexpected server error"));
    }

    @Test
    void apiExceptionKeepsItsStatusAndCode() {
        ApiException ex = new ApiException(HttpStatus.CONFLICT, "SOME_CODE", "Some message") { };

        ResponseEntity<ApiError> response = handler.handleApi(ex);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody()).isEqualTo(new ApiError("SOME_CODE", "Some message"));
    }
}
