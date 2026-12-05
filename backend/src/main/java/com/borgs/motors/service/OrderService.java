package com.borgs.motors.service;

import com.borgs.motors.dto.OrderDtos.CreateOrder;
import com.borgs.motors.dto.OrderDtos.ItemInput;
import com.borgs.motors.dto.OrderDtos.ItemView;
import com.borgs.motors.dto.OrderDtos.OrderView;
import com.borgs.motors.exception.ApiExceptionHandler.FieldException;
import com.borgs.motors.model.OrderItem;
import com.borgs.motors.model.OrderRequest;
import com.borgs.motors.repository.OrderRequestRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {

    private final OrderRequestRepository repo;

    public OrderService(OrderRequestRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public OrderView create(CreateOrder in) {
        boolean delivery = in.fulfillment() == OrderRequest.Fulfillment.DELIVERY;
        String address = in.address() == null ? "" : in.address().trim();
        if (delivery && address.length() < 5) {
            throw new FieldException("address", "Enter the delivery address.");
        }

        OrderRequest order = new OrderRequest();
        order.setOrderNumber(nextOrderNumber());
        order.setCreatedAt(LocalDateTime.now());
        order.setStatus(OrderRequest.Status.NEW);
        order.setCustomerName(in.customerName().trim());
        order.setContactNumber(in.contactNumber().trim());
        order.setFulfillment(in.fulfillment());
        order.setAddress(delivery ? address : "");
        order.setNotes(in.notes() == null ? "" : in.notes().trim());

        BigDecimal total = BigDecimal.ZERO;
        for (ItemInput i : in.items()) {
            OrderItem item = new OrderItem();
            item.setProductId(i.productId());
            item.setProductName(i.name());
            item.setBrand(i.brand());
            item.setUnitPrice(i.unitPrice());
            item.setQuantity(i.quantity());
            BigDecimal line = i.unitPrice().multiply(BigDecimal.valueOf(i.quantity()));
            item.setLineTotal(line);
            total = total.add(line);
            order.addItem(item);
        }
        order.setTotal(total);
        return toView(repo.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderView> list() {
        return repo.findAllByOrderByCreatedAtDesc().stream().map(this::toView).toList();
    }

    @Transactional
    public OrderView updateStatus(Long id, OrderRequest.Status status) {
        OrderRequest order = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        order.setStatus(status);
        return toView(order);
    }

    private String nextOrderNumber() {
        String prefix = "BM-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-";
        long next = repo.countByOrderNumberStartingWith(prefix) + 1;
        return prefix + String.format("%04d", next);
    }

    private OrderView toView(OrderRequest o) {
        List<ItemView> items = o.getItems().stream()
                .map(i -> new ItemView(i.getProductId(), i.getProductName(), i.getBrand(),
                        i.getUnitPrice(), i.getQuantity(), i.getLineTotal()))
                .toList();
        return new OrderView(o.getId(), o.getOrderNumber(), o.getCreatedAt(), o.getStatus().name(),
                o.getCustomerName(), o.getContactNumber(), o.getFulfillment().name(),
                o.getAddress(), o.getNotes(), o.getTotal(), items);
    }
}
