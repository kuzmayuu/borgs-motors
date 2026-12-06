package com.borgsmotors.controller;

import com.borgsmotors.dto.CreateOrderDto;
import com.borgsmotors.model.*;
import com.borgsmotors.repository.OrderRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"})
public class OrderController {
    private final OrderRepository repo;

    public OrderController(OrderRepository repo) { this.repo = repo; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderRequest create(@Valid @RequestBody CreateOrderDto dto) {
        OrderRequest o = new OrderRequest();
        o.setCustomerName(dto.customerName().trim());
        o.setContactNumber(dto.contactNumber().trim());
        for (CreateOrderDto.Item i : dto.items()) {
            OrderItem it = new OrderItem();
            it.setProductId(i.productId());
            it.setProductName(i.productName());
            it.setUnitPrice(i.unitPrice());
            it.setQuantity(i.quantity());
            it.setOrder(o);
            o.getItems().add(it);
        }
        return repo.save(o);
    }

    @GetMapping
    public List<OrderRequest> all() { return repo.findAllByOrderByCreatedAtDesc(); }

    @GetMapping("/{id}")
    public OrderRequest one(@PathVariable Long id) {
        return repo.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    @PatchMapping("/{id}/status")
    public OrderRequest updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        OrderRequest o = one(id);
        try {
            o.setStatus(OrderStatus.valueOf(body.get("status")));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        return repo.save(o);
    }
}