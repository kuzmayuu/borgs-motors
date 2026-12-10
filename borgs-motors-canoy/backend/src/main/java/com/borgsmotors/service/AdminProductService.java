package com.borgsmotors.service;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borgsmotors.dto.AdminProductDto;
import com.borgsmotors.dto.PageMeta;
import com.borgsmotors.entity.Product;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.ProductRepository;
import com.borgsmotors.repository.ProductSpecifications;
import com.borgsmotors.util.Php;

/** Repolidon: the admin Products page (list all products, edit name, price, stock, shown/hidden). */
@Service
public class AdminProductService {
    public static final int PER_PAGE = 20;

    private final ProductRepository products;

    public AdminProductService(ProductRepository products) {
        this.products = products;
    }

    public record ListResult(List<AdminProductDto> products, PageMeta meta) {
    }

    /** visibility: 'shown' | 'hidden' | anything else = all */
    public ListResult list(String search, String visibility, String pageText) {
        var spec = ProductSpecifications.admin(search, visibility);
        PageMeta meta = PageMeta.of(products.count(spec), pageText, PER_PAGE);
        var page = products.findAll(spec, PageRequest.of(meta.offsetIndex(), PER_PAGE, Sort.by("name", "size")));
        return new ListResult(page.map(AdminProductDto::from).getContent(), meta);
    }

    public AdminProductDto requireProduct(int id) {
        if (id < 1) {
            throw new ApiException(404, "Product not found.");
        }
        return products.findForAdminById(id).map(AdminProductDto::from)
                .orElseThrow(() -> new ApiException(404, "Product not found."));
    }

    /** @param b any of { name, price, stock, shown } */
    @Transactional
    public AdminProductDto update(int id, Map<String, Object> b) {
        Map<String, String> errors = new LinkedHashMap<>();
        String name = null;
        BigDecimal price = null;
        Integer stock = null;
        Boolean shown = null;
        if (b.containsKey("name")) {
            String n = OrderService.cleanName(b.get("name"));
            if (n.isEmpty() || n.codePointCount(0, n.length()) > 255) {
                errors.put("name", "Name is required (up to 255 characters).");
            } else {
                name = n;
            }
        }
        if (b.containsKey("price")) {
            Object v = b.get("price");
            double d = Php.toDouble(v);
            if (!Php.isNumeric(v) || d < 0 || d > 9999999) {
                errors.put("price", "Price must be a number from 0 up.");
            } else {
                price = BigDecimal.valueOf(d).setScale(2, RoundingMode.HALF_UP);
            }
        }
        if (b.containsKey("stock")) {
            Long s = wholeNumber(b.get("stock"));
            if (s == null || s > 1000000) {
                errors.put("stock", "Stock must be a whole number from 0 up.");
            } else {
                stock = s.intValue();
            }
        }
        if (b.containsKey("shown")) {
            if (!(b.get("shown") instanceof Boolean bool)) {
                errors.put("shown", "Shown must be true or false.");
            } else {
                shown = bool;
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(422, "Please check the highlighted fields.", errors);
        }
        if (name == null && price == null && stock == null && shown == null) {
            throw new ApiException(422, "Nothing to update.");
        }
        Product p = products.findById(id).orElseThrow(() -> new ApiException(404, "Product not found."));
        if (name != null) {
            p.setName(name);
        }
        if (price != null) {
            p.setPrice(price);
        }
        if (stock != null) {
            p.setStock(stock);
        }
        if (shown != null) {
            p.setFeatured(shown); // shown on the website = featured AND active
            if (shown) {
                p.setActive(true);
            }
        }
        products.saveAndFlush(p);
        return requireProduct(id);
    }

    /** A JSON whole number (7) or digits-only text ("7"); null for anything else (7.5, -1, "abc"). */
    private static Long wholeNumber(Object v) {
        if (v instanceof Integer || v instanceof Long) {
            long n = ((Number) v).longValue();
            return n < 0 ? null : n;
        }
        if (v instanceof BigInteger) {
            return Long.MAX_VALUE; // too big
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
