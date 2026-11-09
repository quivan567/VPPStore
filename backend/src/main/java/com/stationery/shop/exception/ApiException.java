package com.stationery.shop.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * Loi nghiep vu tra ve cho frontend theo dinh dang { "message": "...", "errors": { "field": "..." } }.
 * Dung khi can gan loi vao tung o nhap (vd email trung). Neu chi can message thi co the nem ResponseStatusException.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> errors;

    public ApiException(HttpStatus status, String message) {
        this(status, message, Map.of());
    }

    public ApiException(HttpStatus status, String message, Map<String, String> errors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }

    public static ApiException field(HttpStatus status, String field, String message) {
        return new ApiException(status, message, Map.of(field, message));
    }

    public HttpStatus getStatus() {
        return status;
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
