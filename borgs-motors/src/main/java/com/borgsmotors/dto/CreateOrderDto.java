package com.borgsmotors.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record CreateOrderDto(
    @NotBlank(message = "Name is required") String customerName,

    @NotBlank(message = "Contact number is required")
    @Pattern(regexp = "^(09|\\+639)\\d{9}$", message = "Enter a valid PH mobile number (e.g. 09171234567)")
    String contactNumber,

    @NotEmpty(message = "Cart must have at least one product") @Valid List<Item> items
) {
    public record Item(
        @NotNull Long productId,
        @NotBlank String productName,
        @NotNull @DecimalMin("0.0") BigDecimal unitPrice,
        @Min(1) int quantity
    ) {}
}