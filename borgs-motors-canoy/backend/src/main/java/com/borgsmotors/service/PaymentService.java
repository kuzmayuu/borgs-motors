package com.borgsmotors.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borgsmotors.dto.OrderDto;
import com.borgsmotors.entity.Order;
import com.borgsmotors.entity.OrderItem;
import com.borgsmotors.entity.Payment;
import com.borgsmotors.entity.Product;
import com.borgsmotors.entity.StockAlert;
import com.borgsmotors.entity.StockSetting;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.OrderRepository;
import com.borgsmotors.repository.PaymentRepository;
import com.borgsmotors.repository.ProductRepository;
import com.borgsmotors.repository.StockAlertRepository;
import com.borgsmotors.repository.StockSettingRepository;
import com.borgsmotors.util.Php;

import jakarta.persistence.EntityManager;

/**
 * Repolidon: takes payment for an order (cash or GCash), gives the receipt, deducts stock.
 * Taking a payment is ONE database transaction (@Transactional): if the stock is short or anything fails,
 * nothing is saved.
 */
@Service
public class PaymentService {
    private static final BigDecimal MAX_TENDERED = new BigDecimal("99999999");
    private static final String TRIM = "^[ \\t\\n\\r\\x0B\\x00]+|[ \\t\\n\\r\\x0B\\x00]+$";

    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final ProductRepository products;
    private final StockSettingRepository settings;
    private final StockAlertRepository alerts;
    private final EntityManager em;

    public PaymentService(OrderRepository orders, PaymentRepository payments, ProductRepository products,
                          StockSettingRepository settings, StockAlertRepository alerts, EntityManager em) {
        this.orders = orders;
        this.payments = payments;
        this.products = products;
        this.settings = settings;
        this.alerts = alerts;
        this.em = em;
    }

    /**
     * @param b { method: 'cash'|'ewallet', amount_tendered?: number, reference_no?: string }
     * @return the receipt (see receipt())
     */
    @Transactional
    public Map<String, Object> pay(int orderId, Map<String, Object> b) {
        String method = b.get("method") instanceof String s ? s : "";
        if (!Payment.METHODS.contains(method)) {
            throw new ApiException(422, "Choose a payment method.", Map.of("method", "Choose cash or e-wallet (GCash)."));
        }

        Order order = orders.findByIdForUpdate(orderId).orElseThrow(() -> new ApiException(404, "Order not found."));
        if (!List.of("pending", "contacted").contains(order.getStatus())) {
            throw new ApiException(409, "This order can no longer be paid.");
        }

        // The total is recomputed from the saved order lines. The browser's numbers are never trusted.
        BigDecimal due = order.getItems().stream().map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);

        BigDecimal tendered;
        BigDecimal change;
        String provider = null;
        String reference = null;
        if (method.equals("cash")) {
            Object given = b.get("amount_tendered");
            if (!Php.isNumeric(given) || BigDecimal.valueOf(Php.toDouble(given)).compareTo(MAX_TENDERED) > 0) {
                throw new ApiException(422, "Enter the amount received.",
                        Map.of("amount_tendered", "Enter the amount the customer gave."));
            }
            tendered = BigDecimal.valueOf(Php.toDouble(given)).setScale(2, RoundingMode.HALF_UP);
            if (tendered.compareTo(due) < 0) {
                throw new ApiException(422, "The amount is not enough.",
                        Map.of("amount_tendered", "Enter an amount equal to or more than the total."));
            }
            change = tendered.subtract(due);
        } else {
            reference = b.get("reference_no") instanceof String s ? s.replaceAll(TRIM, "") : "";
            if (reference.isEmpty()) {
                throw new ApiException(422, "Enter the GCash reference number.",
                        Map.of("reference_no", "Enter the GCash reference number."));
            }
            if (reference.codePointCount(0, reference.length()) > 60) {
                throw new ApiException(422, "The reference number is too long.", Map.of("reference_no", "Use up to 60 characters."));
            }
            tendered = due;
            change = BigDecimal.ZERO;
            provider = "GCash";
        }

        deductStock(order);

        String prefix = "TXN-" + LocalDate.now(ZoneId.of("Asia/Manila")).format(DateTimeFormatter.BASIC_ISO_DATE) + "-";
        long base = payments.countByTransactionCodeStartingWith(prefix);
        String code = null;
        for (int tries = 1; tries <= 5 && code == null; tries++) {
            String candidate = prefix + String.format("%04d", base + tries);
            if (!payments.existsByTransactionCode(candidate)) {
                code = candidate;
            }
        }
        if (code == null) {
            throw new IllegalStateException("Could not create a unique transaction code.");
        }
        Payment payment = payments.saveAndFlush(new Payment(orderId, code, method, due, tendered, change, provider, reference));
        em.refresh(payment); // reads paid_at, which the database sets
        order.setStatus("completed");
        return receipt(order, payment);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> receiptForOrder(int orderId) {
        Order order = orders.findById(orderId).filter(o -> orderId > 0)
                .orElseThrow(() -> new ApiException(404, "Order not found."));
        Payment payment = payments.findByOrderId(orderId)
                .orElseThrow(() -> new ApiException(404, "This order has not been paid yet."));
        return receipt(order, payment);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> receiptByCode(String code) {
        Payment payment = (code.matches("^TXN-\\d{8}-\\d{4}$") ? payments.findByTransactionCode(code) : java.util.Optional.<Payment>empty())
                .orElseThrow(() -> new ApiException(404, "Receipt not found."));
        Order order = orders.findById(payment.getOrderId()).orElseThrow(() -> new ApiException(404, "Receipt not found."));
        return receipt(order, payment);
    }

    /**
     * Subtracts the sold quantities from products.stock. Stock can never go below zero.
     * A product that no longer exists is skipped. Opens a low-stock alert when stock reaches its threshold.
     */
    private void deductStock(Order order) {
        Map<Integer, Integer> need = new LinkedHashMap<>(); // productId => quantity (a product could be on two lines)
        for (OrderItem item : order.getItems()) {
            need.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }
        Map<Integer, Product> locked = products.lockByIds(need.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<Integer, Integer> thresholds = settings.findAllById(locked.keySet()).stream()
                .collect(Collectors.toMap(StockSetting::getProductId, StockSetting::getLowStockThreshold));

        for (var entry : need.entrySet()) {
            Product p = locked.get(entry.getKey());
            if (p == null) {
                continue;
            }
            if (p.getStock() < entry.getValue()) {
                throw new ApiException(409, "Not enough stock for " + p.getName() + " (only " + p.getStock() + " left).");
            }
            int left = p.getStock() - entry.getValue();
            p.setStock(left);
            if (left <= thresholds.getOrDefault(p.getId(), StockService.DEFAULT_THRESHOLD)
                    && !alerts.existsByProductIdAndResolvedFalse(p.getId())) {
                alerts.save(new StockAlert(p.getId(), p.getName(), left));
            }
        }
    }

    /** What the receipt page shows. */
    private static Map<String, Object> receipt(Order order, Payment p) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("transaction_code", p.getTransactionCode());
        r.put("paid_at", p.getPaidAt() == null ? null : p.getPaidAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss")));
        r.put("reference_number", order.getReferenceNumber());
        r.put("customer_name", order.getCustomerName());
        r.put("contact_number", order.getContactNumber());
        r.put("items", order.getItems().stream().map(OrderDto.ItemDto::from).toList());
        r.put("total", p.getAmountDue());
        r.put("method", p.getMethod());
        r.put("amount_tendered", p.getAmountTendered());
        r.put("change_due", p.getChangeDue());
        r.put("provider", p.getProvider());
        r.put("reference_no", p.getReferenceNo());
        return r;
    }
}
