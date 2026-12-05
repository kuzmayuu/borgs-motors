package com.borgs.motors.controller;

import com.borgs.motors.dto.OrderDtos.CreateOrder;
import com.borgs.motors.dto.OrderDtos.OrderView;
import com.borgs.motors.dto.OrderDtos.StatusUpdate;
import com.borgs.motors.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderView create(@Valid @RequestBody CreateOrder body) {
        return service.create(body);
    }

    @GetMapping
    public List<OrderView> list() {
        return service.list();
    }

    @PatchMapping("/{id}/status")
    public OrderView updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdate body) {
        return service.updateStatus(id, body.status());
    }
}
