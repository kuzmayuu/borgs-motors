package com.borgsmotors.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borgsmotors.dto.OrderDto;
import com.borgsmotors.entity.Order;
import com.borgsmotors.entity.OrderItem;
import com.borgsmotors.entity.Product;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.OrderRepository;
import com.borgsmotors.repository.OrderSpecifications;
import com.borgsmotors.repository.ProductRepository;
import com.borgsmotors.util.Php;

/**
 * Repolidon: checkout orders and the admin order list.
 * Prices always come from the database (never from the browser), and stock is checked before saving.
 */
@Service
public class OrderService {
    public static final int MAX_LINES = 50;
    public static final int MAX_QUANTITY = 99;
    public static final int ADMIN_LIST_LIMIT = 200;

    private static final String REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I: easy to read out
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orders;
    private final ProductRepository products;

    public OrderService(OrderRepository orders, ProductRepository products) {
        this.orders = orders;
        this.products = products;
    }

    /* ------------------------------------------------------------ checkout */

    /**
     * Validates the checkout form and cart, then saves the order.
     * @param b { customerName, contactNumber, items: [{ productId, quantity }] }
     * @return the reference number (the only thing a customer gets back)
     */
    @Transactional
    public String placeOrder(Map<String, Object> b) {
        Map<String, String> errors = new LinkedHashMap<>();
        String name = cleanName(b.get("customerName"));
        String phone = cleanPhone(b.get("contactNumber"));
        String e;
        if ((e = nameError(name)) != null) {
            errors.put("customerName", e);
        }
        if ((e = phoneError(phone)) != null) {
            errors.put("contactNumber", e);
        }

        // productId => quantity (the same product listed twice is merged). Prices from the browser are ignored.
        Map<Long, Long> qty = new LinkedHashMap<>();
        Object raw = b.get("items");
        Collection<?> items = raw instanceof List<?> l ? l : raw instanceof Map<?, ?> m ? m.values() : null;
        if (items == null || items.isEmpty()) {
            errors.put("items", "Your cart is empty. Add a product first.");
        } else if (items.size() > MAX_LINES) {
            errors.put("items", "Too many different products in one order.");
        } else {
            for (Object it : items) {
                boolean obj = it instanceof Map<?, ?> || it instanceof List<?>;
                long pid = obj && Php.isNumeric(Php.get(it, "productId")) ? Php.toInt(Php.get(it, "productId")) : 0;
                long q = obj && Php.isNumeric(Php.get(it, "quantity")) ? Php.toInt(Php.get(it, "quantity")) : 0;
                if (pid < 1 || q < 1 || q > MAX_QUANTITY) {
                    errors.put("items", "A product or quantity in your cart is not valid.");
                    break;
                }
                qty.merge(pid, q, Long::sum);
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(422, "Please check your details.", errors);
        }

        Map<Long, Product> found = new LinkedHashMap<>();
        List<Integer> ids = qty.keySet().stream().filter(id -> id <= Integer.MAX_VALUE).map(Long::intValue).toList();
        for (Product p : products.findShownByIds(ids)) {
            found.put((long) p.getId(), p);
        }
        for (var entry : qty.entrySet()) {
            Product p = found.get(entry.getKey());
            if (p == null) {
                String msg = "A product in your cart is no longer sold. Please review your cart.";
                throw new ApiException(422, msg, Map.of("items", msg));
            }
            if (p.getStock() < entry.getValue()) {
                String msg = p.getStock() <= 0
                        ? p.getName() + " is out of stock. Please remove it from your cart."
                        : "Only " + p.getStock() + " of " + p.getName() + " left. Please lower the quantity.";
                throw new ApiException(422, msg, Map.of("items", msg));
            }
        }

        BigDecimal total = BigDecimal.ZERO;
        List<OrderItem> lines = new ArrayList<>();
        for (var entry : qty.entrySet()) {
            Product p = found.get(entry.getKey());
            total = total.add(p.getPrice().multiply(BigDecimal.valueOf(entry.getValue())));
            lines.add(new OrderItem(p.getId(), p.getName(), p.getPrice(), entry.getValue().intValue()));
        }

        String reference = null;
        for (int tries = 0; tries < 5 && reference == null; tries++) {
            String candidate = makeReference();
            if (!orders.existsByReferenceNumber(candidate)) {
                reference = candidate;
            }
        }
        if (reference == null) {
            throw new IllegalStateException("Could not create a unique reference number.");
        }
        Order order = new Order(reference, name, phone, total.setScale(2, RoundingMode.HALF_UP));
        lines.forEach(order::addItem);
        orders.save(order); // order + items saved together in one transaction
        return reference;
    }

    /* ------------------------------------------------------------ admin */

    /** Newest first (up to 200). An unknown status means "all statuses". */
    @Transactional(readOnly = true)
    public List<OrderDto> list(String status, String search) {
        String s = Order.STATUSES.contains(status) ? status : "";
        Sort newestFirst = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        return orders.findAll(OrderSpecifications.search(s, search), PageRequest.of(0, ADMIN_LIST_LIMIT, newestFirst))
                .map(OrderDto::from).getContent();
    }

    @Transactional(readOnly = true)
    public OrderDto requireOrder(int id) {
        return orders.findById(Math.max(id, 0)).filter(o -> id > 0).map(OrderDto::from)
                .orElseThrow(() -> new ApiException(404, "Order not found."));
    }

    /** Admin edits: status, customer_name, contact_number (any of them). */
    @Transactional
    public OrderDto update(int id, Map<String, Object> b) {
        String currentStatus = orders.findById(id).map(Order::getStatus)
                .orElseThrow(() -> new ApiException(404, "Order not found."));
        Map<String, String> errors = new LinkedHashMap<>();
        String status = null, name = null, phone = null;
        if (b.containsKey("status")) {
            if (!(b.get("status") instanceof String st) || !Order.STATUSES.contains(st)) {
                errors.put("status", "Status must be one of: " + String.join(", ", Order.STATUSES) + ".");
            } else if (!st.equals(currentStatus) && st.equals("completed")) {
                errors.put("status", "An order is completed by taking payment.");
            } else if (!st.equals(currentStatus) && currentStatus.equals("completed")) {
                errors.put("status", "A paid order cannot be changed.");
            } else {
                status = st;
            }
        }
        if (b.containsKey("customer_name")) {
            String n = cleanName(b.get("customer_name"));
            String e = nameError(n);
            if (e != null) {
                errors.put("customer_name", e);
            } else {
                name = n;
            }
        }
        if (b.containsKey("contact_number")) {
            String p = cleanPhone(b.get("contact_number"));
            String e = phoneError(p);
            if (e != null) {
                errors.put("contact_number", e);
            } else {
                phone = p;
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(422, "Please check the highlighted fields.", errors);
        }
        if (status == null && name == null && phone == null) {
            throw new ApiException(422, "Nothing to update.");
        }
        Order o = orders.findById(id).orElseThrow(() -> new ApiException(404, "Order not found."));
        if (status != null) {
            o.setStatus(status);
        }
        if (name != null) {
            o.setCustomerName(name);
        }
        if (phone != null) {
            o.setContactNumber(phone);
        }
        orders.saveAndFlush(o);
        return OrderDto.from(o);
    }

    /* ------------------------------------------------------------ rules (also used by AdminProductService) */

    /** Trims and turns runs of spaces into one space. Anything that is not text becomes "". */
    public static String cleanName(Object v) {
        return v instanceof String s ? s.replaceAll("\\s+", " ").strip() : "";
    }

    /** Removes spaces, dashes and brackets: "0917-123 4567" -> "09171234567". */
    public static String cleanPhone(Object v) {
        return v instanceof String s ? s.replaceAll("[\\s\\-()]+", "") : "";
    }

    public static String nameError(String name) {
        if (name.isEmpty()) {
            return "Please enter your name.";
        }
        int len = name.codePointCount(0, name.length());
        return (len < 2 || len > 120) ? "Name must be 2 to 120 characters." : null;
    }

    /** Philippine mobile numbers: 09XXXXXXXXX or +639XXXXXXXXX. */
    public static String phoneError(String phone) {
        if (phone.isEmpty()) {
            return "Please enter your contact number.";
        }
        return phone.matches("^(09|\\+639)\\d{9}$") ? null : "Enter a valid mobile number, like 09171234567.";
    }

    /** BM-20261207-K7P4TX */
    public static String makeReference() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            code.append(REF_ALPHABET.charAt(RANDOM.nextInt(REF_ALPHABET.length())));
        }
        return "BM-" + LocalDate.now(ZoneId.of("Asia/Manila")).format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + code;
    }
}
