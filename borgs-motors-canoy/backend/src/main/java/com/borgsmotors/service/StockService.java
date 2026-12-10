package com.borgsmotors.service;

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borgsmotors.dto.PageMeta;
import com.borgsmotors.entity.StockSetting;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.ProductRepository;
import com.borgsmotors.repository.ProductSpecifications;
import com.borgsmotors.repository.StockAlertRepository;
import com.borgsmotors.repository.StockSettingRepository;
import com.borgsmotors.util.Php;

/** Repolidon: the admin Inventory page (stock levels, low-stock thresholds) and low-stock alerts. */
@Service
public class StockService {
    public static final int PER_PAGE = 20;
    /** Used when a product has no row in stock_settings. */
    public static final int DEFAULT_THRESHOLD = 3;
    private static final long MAX_THRESHOLD = 1_000_000;

    private final StockSettingRepository settings;
    private final StockAlertRepository alerts;
    private final ProductRepository products;

    public StockService(StockSettingRepository settings, StockAlertRepository alerts, ProductRepository products) {
        this.settings = settings;
        this.alerts = alerts;
        this.products = products;
    }

    public record InventoryResult(List<Map<String, Object>> items, PageMeta meta) {
    }

    /** filter 'low' = only products at or below their threshold, anything else = all. */
    public InventoryResult inventory(String search, String filter, String pageText) {
        String like = ProductSpecifications.like(search);
        int lowOnly = "low".equals(filter) ? 1 : 0;
        PageMeta meta = PageMeta.of(settings.countInventory(search, like, lowOnly), pageText, PER_PAGE);
        List<Map<String, Object>> items = new ArrayList<>();
        for (var r : settings.inventory(search, like, lowOnly, PER_PAGE, meta.offsetIndex() * PER_PAGE)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("name", r.getName());
            m.put("brand", r.getBrand());
            m.put("size", r.getSize());
            m.put("stock", r.getStock());
            m.put("threshold", r.getThreshold());
            m.put("low", r.getStock() <= r.getThreshold());
            items.add(m);
        }
        return new InventoryResult(items, meta);
    }

    /**
     * Open alerts. An alert whose product has been restocked above its threshold (or no longer exists)
     * is closed here, so the list and the banner always match the real stock.
     */
    @Transactional
    public List<Map<String, Object>> openAlerts() {
        List<Map<String, Object>> open = new ArrayList<>();
        List<Integer> close = new ArrayList<>();
        for (var r : alerts.findOpenWithCurrentStock()) {
            boolean stillLow = r.getCurrentStock() != null && r.getCurrentStock() <= r.getThreshold();
            if (!stillLow) {
                close.add(r.getId());
                continue;
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("product_id", r.getProductId());
            m.put("product_name", r.getProductName());
            m.put("quantity_at_alert", r.getQuantityAtAlert());
            m.put("current_stock", r.getCurrentStock());
            m.put("threshold", r.getThreshold());
            m.put("created_at", r.getCreatedAt());
            open.add(m);
        }
        if (!close.isEmpty()) {
            alerts.resolve(close);
        }
        return open;
    }

    @Transactional
    public void resolveAlert(int id) {
        if (id < 1 || !alerts.existsById(id)) {
            throw new ApiException(404, "Alert not found.");
        }
        alerts.resolve(List.of(id));
    }

    /** @param b { low_stock_threshold } */
    @Transactional
    public Map<String, Object> setThreshold(int productId, Map<String, Object> b) {
        if (productId < 1 || !products.existsById(productId)) {
            throw new ApiException(404, "Product not found.");
        }
        Long v = wholeNumber(b.get("low_stock_threshold"));
        if (v == null || v > MAX_THRESHOLD) {
            String msg = "Threshold must be a whole number from 0 up.";
            throw new ApiException(422, msg, Map.of("low_stock_threshold", msg));
        }
        settings.save(new StockSetting(productId, v.intValue()));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("product_id", productId);
        out.put("low_stock_threshold", v.intValue());
        return out;
    }

    /** A JSON whole number (5) or digits-only text ("5"); null for anything else (2.5, -1, "x"). */
    private static Long wholeNumber(Object v) {
        if (v instanceof Integer || v instanceof Long) {
            long n = ((Number) v).longValue();
            return n < 0 ? null : n;
        }
        if (v instanceof BigInteger) {
            return Long.MAX_VALUE;
        }
        if (v instanceof String s && Php.isDigits(s)) {
            try {
                return Long.parseLong(s);
            } catch (NumberFormatException e) {
                return Long.MAX_VALUE;
            }
        }
        return null;
    }
}
