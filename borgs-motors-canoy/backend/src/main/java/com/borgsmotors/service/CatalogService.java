package com.borgsmotors.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.borgsmotors.dto.NameCountDto;
import com.borgsmotors.dto.PageMeta;
import com.borgsmotors.dto.ProductDto;
import com.borgsmotors.entity.Brand;
import com.borgsmotors.entity.Category;
import com.borgsmotors.entity.Product;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.BrandRepository;
import com.borgsmotors.repository.CategoryRepository;
import com.borgsmotors.repository.ProductRepository;
import com.borgsmotors.repository.ProductSpecifications;
import com.borgsmotors.repository.ProductSpecifications.CatalogFilter;
import com.borgsmotors.util.Php;

/**
 * Go: the product catalog and the cart check.
 * Search, filters, sorting, pagination (12 per page), related products and cart validation.
 */
@Service
public class CatalogService {
    public static final int PER_PAGE = 12;
    public static final int RELATED_LIMIT = 4;
    public static final int FEATURED_LIMIT = 8;
    public static final int MAX_CART_LINES = 100;

    /** Home page tiles link to /products?category=<tile name>; these tiles cover several categories. */
    private static final Map<String, List<String>> TILE_ALIASES = Map.of(
            "tires", List.of("Wheels & Tires"),
            "riding-gear", List.of("Accessories"),
            "parts", List.of("Electrical & Lights", "Brakes", "Exhaust", "Mirrors", "Handlebar & Controls",
                             "Body & Frame", "Engine & Drive", "Hardware", "Car Parts"),
            "services", List.of());

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final BrandRepository brands;

    public CatalogService(ProductRepository products, CategoryRepository categories, BrandRepository brands) {
        this.products = products;
        this.categories = categories;
        this.brands = brands;
    }

    public record SearchResult(List<ProductDto> products, PageMeta meta) {
    }

    /** One page of shown products. Keys: search, category, brand, availability, min_price, max_price, sort, page. */
    public SearchResult search(Map<String, String> q) {
        CatalogFilter filter = new CatalogFilter(
                q.getOrDefault("search", ""),
                categoryIds(q.getOrDefault("category", "")),
                brandIds(q.getOrDefault("brand", "")),
                q.getOrDefault("availability", ""),
                price(q.getOrDefault("min_price", "")),
                price(q.getOrDefault("max_price", "")));
        var spec = ProductSpecifications.catalog(filter);
        long total = products.count(spec);
        PageMeta meta = PageMeta.of(total, q.getOrDefault("page", ""), PER_PAGE);
        Sort sort = switch (q.getOrDefault("sort", "")) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.asc("name"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.asc("name"));
            default -> Sort.by("name", "size");
        };
        List<ProductDto> page = products.findAll(spec, PageRequest.of(meta.offsetIndex(), PER_PAGE, sort))
                .map(ProductDto::from).getContent();
        return new SearchResult(page, meta);
    }

    public record ProductWithRelated(ProductDto product, List<ProductDto> related) {
    }

    public Optional<ProductWithRelated> productWithRelated(int id) {
        if (id < 1) {
            return Optional.empty();
        }
        return products.findShownById(id).map(p -> new ProductWithRelated(ProductDto.from(p),
                products.findRelated(p.getCategory().getId(), p.getId(), PageRequest.of(0, RELATED_LIMIT))
                        .stream().map(ProductDto::from).toList()));
    }

    public List<ProductDto> featured() {
        return products.findFeatured(PageRequest.of(0, FEATURED_LIMIT)).stream().map(ProductDto::from).toList();
    }

    public List<NameCountDto> categories() {
        return categories.findWithShownProductCounts().stream().map(NameCountDto::from).toList();
    }

    public List<NameCountDto> brands() {
        return brands.findWithShownProductCounts().stream().map(NameCountDto::from).toList();
    }

    /**
     * Checks a cart against the database before checkout: fresh price and stock per line,
     * removes products that are no longer sold, lowers quantities that are above the stock.
     * @param body decoded JSON: { items: [{ product_id, quantity }] }
     */
    public List<Map<String, Object>> validateCart(Object body) {
        Object raw = Php.get(body, "items");
        Collection<?> items = raw instanceof List<?> l ? l : raw instanceof Map<?, ?> m ? m.values() : null;
        if (items == null || items.size() > MAX_CART_LINES) {
            throw new ApiException(422, "Send { \"items\": [{ \"product_id\": 1, \"quantity\": 2 }] }.");
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object it : items) {
            long id = Php.toInt(Php.get(it, "product_id"));
            Object q = Php.get(it, "quantity");
            long want = Math.max(1, q == null ? 1 : Php.toInt(q));
            Optional<Product> found = id >= 1 && id <= Integer.MAX_VALUE ? products.findShownById((int) id) : Optional.empty();
            Map<String, Object> line = new LinkedHashMap<>();
            line.put("product_id", id);
            if (found.isEmpty()) {
                line.put("name", null);
                line.put("valid", false);
                line.put("message", "This product is no longer sold and was removed.");
                out.add(line);
                continue;
            }
            Product p = found.get();
            line.put("name", p.getName());
            line.put("price", p.getPrice());
            line.put("stock", p.getStock());
            line.put("quantity", Math.min(want, p.getStock()));
            line.put("valid", p.getStock() > 0);
            line.put("message", null);
            if (p.getStock() <= 0) {
                line.put("message", "Out of stock, removed from your cart.");
            } else if (want > p.getStock()) {
                line.put("message", "Only " + p.getStock() + " left, quantity was lowered.");
            }
            out.add(line);
        }
        return out;
    }

    /** Category ids for a slug, a name or a Home page tile name. null = no filter, empty = nothing matches. */
    private List<Integer> categoryIds(String value) {
        if (value.isEmpty()) {
            return null;
        }
        String wanted = Php.slug(value);
        List<String> names = TILE_ALIASES.get(wanted);
        List<Integer> ids = new ArrayList<>();
        for (Category c : categories.findAll()) {
            if (names != null ? names.contains(c.getName()) : Php.slug(c.getName()).equals(wanted)) {
                ids.add(c.getId());
            }
        }
        return ids;
    }

    /** Brand ids for a slug or name. null = no filter, empty = nothing matches. */
    private List<Integer> brandIds(String value) {
        if (value.isEmpty()) {
            return null;
        }
        String wanted = Php.slug(value);
        List<Integer> ids = new ArrayList<>();
        for (Brand b : brands.findAll()) {
            if (Php.slug(b.getName()).equals(wanted)) {
                ids.add(b.getId());
            }
        }
        return ids;
    }

    private static BigDecimal price(String s) {
        return Php.isNumeric(s) ? BigDecimal.valueOf(Php.toDouble(s)) : null;
    }
}
