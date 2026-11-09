package com.stationery.shop.service;

import com.stationery.shop.dto.TrackingDtos.Counter;
import com.stationery.shop.dto.TrackingDtos.EventDto;
import com.stationery.shop.dto.TrackingDtos.SummaryResponse;
import com.stationery.shop.dto.TrackingDtos.TrackRequest;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.TrackingEvent;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.TrackingEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Ghi va thong ke hanh vi nguoi dung.
 * Quy uoc: chi nhan cac su kien trong ALLOWED (chong rac vi endpoint cong khai); du lieu qua dai bi cat/bo;
 * "conversion" = so su kien purchase / so lan xem san pham (%), lam tron 1 chu so.
 */
@Service
public class TrackingService {

    private static final Logger log = LoggerFactory.getLogger(TrackingService.class);

    static final Set<String> ALLOWED = Set.of("page_view", "search", "search_results", "view_product", "add_to_cart",
            "purchase", "chat_open", "chat_message", "login", "register", "logout");

    private static final int MAX_PROPS = 2000;
    private static final int TOP_LIMIT = 8;
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {
    };

    private final TrackingEventRepository events;
    private final ProductRepository products;
    private final JsonMapper json;

    public TrackingService(TrackingEventRepository events, ProductRepository products, JsonMapper json) {
        this.events = events;
        this.products = products;
        this.json = json;
    }

    /** Ghi 1 su kien. Du lieu khong hop le thi bo qua im lang (khong nem loi). userId lay tu session server. */
    @Transactional
    public void record(TrackRequest req, Long userId) {
        if (req == null || req.name() == null) {
            return;
        }
        String name = req.name().trim().toLowerCase();
        if (!ALLOWED.contains(name)) {
            return;
        }
        Map<String, Object> props = req.props() == null ? Map.of() : req.props();

        TrackingEvent e = new TrackingEvent();
        e.setEventName(name);
        e.setPath(cut(blankTo(req.path(), "/"), 255));
        e.setSessionId(cut(blankTo(req.sessionId(), "unknown"), 64));
        e.setUserId(userId);
        e.setProps(serialize(props));
        e.setLabel(labelOf(name, props, e.getPath()));
        events.save(e);
    }

    @Transactional(readOnly = true)
    public SummaryResponse summary(int days) {
        LocalDateTime since = sinceOf(days);
        Map<String, Long> byName = new java.util.HashMap<>();
        for (Object[] row : events.countByName(since)) {
            byName.put((String) row[0], (Long) row[1]);
        }
        long views = byName.getOrDefault("view_product", 0L);
        long purchases = byName.getOrDefault("purchase", 0L);
        double conversion = views > 0 ? Math.round(purchases * 1000.0 / views) / 10.0 : 0;

        return new SummaryResponse(
                days,
                byName.values().stream().mapToLong(Long::longValue).sum(),
                events.countSessions(since),
                byName.getOrDefault("page_view", 0L),
                views,
                byName.getOrDefault("add_to_cart", 0L),
                purchases,
                byName.getOrDefault("search", 0L),
                byName.getOrDefault("chat_message", 0L),
                conversion,
                top("view_product", since),
                top("search", since),
                top("page_view", since));
    }

    @Transactional(readOnly = true)
    public List<EventDto> recent(String name, int size) {
        String filter = name == null ? "" : name.trim().toLowerCase();
        int limit = Math.min(Math.max(size, 1), 200);
        return events.recent(filter, PageRequest.of(0, limit)).stream().map(this::toDto).toList();
    }

    @Transactional
    public void clearAll() {
        events.deleteAllInBatch();
    }

    /** Tao ~40 phien truy cap gia lap trong 7 ngay gan day de demo trang thong ke. Tra ve so su kien da tao. */
    @Transactional
    public int seedDemo() {
        List<Product> list = products.findAllActive();
        if (list.isEmpty()) {
            return 0;
        }
        String[] terms = {"bút gel", "vở ô ly", "giấy a4", "kéo", "sổ tay", "bút bi", "file còng"};
        ThreadLocalRandom rnd = ThreadLocalRandom.current();
        List<TrackingEvent> out = new ArrayList<>();

        for (int s = 0; s < 40; s++) {
            String session = "demo-" + System.currentTimeMillis() % 100000 + "-" + s;
            LocalDateTime[] t = {LocalDateTime.now().minusSeconds(rnd.nextLong(7L * 24 * 3600))};
            java.util.function.BiConsumer<String, Map<String, Object>> push = (name, props) -> {
                t[0] = t[0].plusSeconds(10 + rnd.nextInt(60));
                if (t[0].isAfter(LocalDateTime.now())) {
                    t[0] = LocalDateTime.now();
                }
                String path = props.get("path") instanceof String p ? p : "/";
                TrackingEvent e = new TrackingEvent();
                e.setEventName(name);
                e.setPath(path);
                e.setSessionId(session);
                e.setProps(serialize(props));
                e.setLabel(labelOf(name, props, path));
                e.setCreatedAt(t[0]);
                out.add(e);
            };

            push.accept("page_view", Map.of("path", "/"));
            if (rnd.nextDouble() < 0.6) {
                String term = terms[rnd.nextInt(terms.length)];
                push.accept("search", Map.of("term", term, "path", "/products"));
                push.accept("search_results", Map.of("term", term, "path", "/products"));
            }
            boolean carted = false;
            for (int v = 0, views = 1 + rnd.nextInt(4); v < views; v++) {
                Product p = list.get(rnd.nextInt(list.size()));
                String path = "/products/" + p.getId();
                push.accept("page_view", Map.of("path", path));
                push.accept("view_product", Map.of("productId", p.getId(), "name", p.getName(), "path", path));
                if (rnd.nextDouble() < 0.4) {
                    push.accept("add_to_cart", Map.of("productId", p.getId(), "quantity", 1 + rnd.nextInt(3), "path", path));
                    carted = true;
                }
            }
            if (rnd.nextDouble() < 0.3) {
                push.accept("chat_open", Map.of());
                for (int m = 0, n = 1 + rnd.nextInt(3); m < n; m++) {
                    push.accept("chat_message", Map.of("length", 10 + rnd.nextInt(40)));
                }
            }
            if (carted && rnd.nextBoolean()) {
                push.accept("page_view", Map.of("path", "/checkout"));
                push.accept("purchase", Map.of("orderId", 100 + s, "total", 20000 + rnd.nextInt(15) * 10000, "path", "/checkout"));
            }
        }
        events.saveAll(out);
        return out.size();
    }

    // ---------------------------------------------------------------- helpers

    private List<Counter> top(String name, LocalDateTime since) {
        return events.topLabels(name, since, PageRequest.of(0, TOP_LIMIT)).stream()
                .map(r -> new Counter((String) r[0], (Long) r[1])).toList();
    }

    private static LocalDateTime sinceOf(int days) {
        return days > 0 ? LocalDateTime.now().minusDays(days) : LocalDateTime.of(2000, 1, 1, 0, 0);
    }

    private String serialize(Map<String, Object> props) {
        if (props.isEmpty()) {
            return null;
        }
        try {
            String s = json.writeValueAsString(props);
            return s.length() <= MAX_PROPS ? s : null; // qua dai -> bo props, van giu su kien
        } catch (Exception ex) {
            return null;
        }
    }

    private Map<String, Object> parse(String props) {
        if (props == null || props.isBlank()) {
            return Collections.emptyMap();
        }
        try {
            return json.readValue(props, MAP_TYPE);
        } catch (Exception ex) {
            log.debug("props khong doc duoc: {}", ex.getMessage());
            return Collections.emptyMap();
        }
    }

    private EventDto toDto(TrackingEvent e) {
        return new EventDto(e.getId(), e.getEventName(), parse(e.getProps()), e.getPath(), e.getSessionId(),
                e.getUserId(), e.getCreatedAt());
    }

    private static String labelOf(String name, Map<String, Object> props, String path) {
        return switch (name) {
            case "view_product" -> text(props.get("name"), 255);
            case "search", "search_results" -> {
                String term = text(props.get("term"), 100);
                yield term == null ? null : term.toLowerCase();
            }
            case "page_view" -> {
                String p = props.get("path") instanceof String s && !s.isBlank() ? s : path;
                yield cut(p.replaceAll("/\\d+", "/:id"), 255); // /products/12 -> /products/:id
            }
            default -> null;
        };
    }

    private static String text(Object o, int max) {
        if (o == null) {
            return null;
        }
        String s = o.toString().trim();
        return s.isEmpty() ? null : cut(s, max);
    }

    private static String blankTo(String s, String fallback) {
        return s == null || s.isBlank() ? fallback : s.trim();
    }

    private static String cut(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max);
    }
}
