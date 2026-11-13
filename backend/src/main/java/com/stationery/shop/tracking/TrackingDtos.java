package com.stationery.shop.tracking;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Request/response cua nhom Tracking (xem docs/api-contract.md muc 6). */
public final class TrackingDtos {

    private TrackingDtos() {
    }

    /** Body POST /api/tracking. Cac truong khac Frontend gui them (id, time, userId) duoc bo qua. */
    public record TrackRequest(String name, Map<String, Object> props, String path, String sessionId) {
    }

    public record Counter(String label, long value) {
    }

    public record SummaryResponse(
            int days,
            long total,
            long sessions,
            long pageViews,
            long views,
            long carts,
            long purchases,
            long searches,
            long chatMessages,
            double conversion,
            List<Counter> topProducts,
            List<Counter> topSearches,
            List<Counter> topPages) {
    }

    public record EventDto(Long id, String name, Map<String, Object> props, String path, String sessionId,
                           Long userId, LocalDateTime time) {
    }
}
