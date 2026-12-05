package com.borgs.motors.dto;

import com.borgs.motors.model.OrderRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderDtos {

    public record ItemInput(
            @NotBlank String productId,
            @NotBlank String name,
            String brand,
            @NotNull @DecimalMin("0.0") BigDecimal unitPrice,
            @Min(1) int quantity) {}

    public record CreateOrder(
            @NotBlank(message = "Enter your full name.")
            @Size(min = 2, max = 100, message = "Enter your full name.")
            String customerName,

            @NotBlank(message = "Enter a valid mobile number, like 09561506729.")
            @Pattern(regexp = "^(09\\d{9}|\\+639\\d{9})$", message = "Enter a valid mobile number, like 09561506729.")
            String contactNumber,

            @NotNull(message = "Choose pickup or delivery.")
            OrderRequest.Fulfillment fulfillment,

            String address,

            @Size(max = 500, message = "Notes are too long.")
            String notes,

            @NotEmpty(message = "Your cart needs at least one product before you can send a request.")
            @Valid
            List<ItemInput> items) {}

    public record StatusUpdate(@NotNull OrderRequest.Status status) {}

    public record ItemView(String productId, String name, String brand,
                           BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {}

    public record OrderView(Long id, String orderNumber, LocalDateTime createdAt, String status,
                            String customerName, String contactNumber, String fulfillment,
                            String address, String notes, BigDecimal total, List<ItemView> items) {}
}
