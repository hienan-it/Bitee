package io.github.hienan502.bitee.common;

import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * The one place that maps exceptions to {@link ApiError} bodies (ADR 005):
 * <ul>
 *   <li>{@link ApiException}: its own status and code (e.g. 400 {@code UNKNOWN_TAG}).</li>
 *   <li>Bad request input: 400 {@code INVALID_PARAMETER}.</li>
 *   <li>Unknown path: 404 {@code NOT_FOUND}.</li>
 *   <li>Other Spring MVC errors (e.g. 405): their status, code = status name.</li>
 *   <li>Anything else: 500 {@code INTERNAL_ERROR}, logged, details not leaked.</li>
 * </ul>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ApiError> handleApi(ApiException ex) {
        return body(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ApiError> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return invalid("Invalid value for parameter '" + ex.getName() + "'");
    }

    @ExceptionHandler({
            MissingServletRequestParameterException.class,
            MissingRequestHeaderException.class,
            HandlerMethodValidationException.class,
            HttpMessageNotReadableException.class})
    ResponseEntity<ApiError> handleBadInput(Exception ex) {
        String message = ex instanceof ErrorResponse er && er.getBody().getDetail() != null
                ? er.getBody().getDetail()
                : "Malformed request";
        return invalid(message);
    }

    /** Bean validation of a request body: name every failing field, e.g. "solo: must not be null". */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> handleInvalidBody(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .sorted()
                .collect(Collectors.joining("; "));
        return invalid(message.isEmpty() ? "Invalid request body" : message);
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    ResponseEntity<ApiError> handleNotFound(Exception ex) {
        return body(HttpStatus.NOT_FOUND, "NOT_FOUND", "No such endpoint");
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> handleOther(Exception ex) {
        if (ex instanceof ErrorResponse er && !er.getStatusCode().is5xxServerError()) {
            HttpStatusCode status = er.getStatusCode();
            String code = status instanceof HttpStatus known ? known.name() : "HTTP_" + status.value();
            String detail = er.getBody().getDetail();
            return body(status, code, detail != null ? detail : code);
        }
        log.error("Unhandled exception", ex);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Unexpected server error");
    }

    private static ResponseEntity<ApiError> invalid(String message) {
        return body(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", message);
    }

    private static ResponseEntity<ApiError> body(HttpStatusCode status, String code, String message) {
        return ResponseEntity.status(status).body(new ApiError(code, message));
    }
}
