package com.borgsmotors.dto;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;

import com.borgsmotors.entity.Order;
import com.borgsmotors.entity.OrderItem;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Repolidon: an order as the admin sees it. */
public record OrderDto(Integer id,
                       @JsonProperty("reference_number") String referenceNumber,
                       @JsonProperty("customer_name") String customerName,
                       @JsonProperty("contact_number") String contactNumber,
                       String status,
                       BigDecimal total,
                       @JsonProperty("created_at") String createdAt,
                       List<ItemDto> items) {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    public record ItemDto(Integer id,
                          @JsonProperty("product_id") int productId,
                          @JsonProperty("product_name") String productName,
                          @JsonProperty("unit_price") BigDecimal unitPrice,
                          int quantity,
                          @JsonProperty("line_total") BigDecimal lineTotal) {

        public static ItemDto from(OrderItem i) {
            return new ItemDto(i.getId(), i.getProductId(), i.getProductName(), i.getUnitPrice(), i.getQuantity(), i.getLineTotal());
        }
    }

    /** Call inside a transaction (the items are loaded on demand). */
    public static OrderDto from(Order o) {
        return new OrderDto(o.getId(), o.getReferenceNumber(), o.getCustomerName(), o.getContactNumber(), o.getStatus(),
                o.getTotal(), o.getCreatedAt() == null ? null : o.getCreatedAt().format(TIME),
                o.getItems().stream().map(ItemDto::from).toList());
    }
}
