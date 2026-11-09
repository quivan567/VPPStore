package com.stationery.shop.controller;

import com.stationery.shop.dto.TrackingDtos.EventDto;
import com.stationery.shop.dto.TrackingDtos.SummaryResponse;
import com.stationery.shop.service.TrackingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Thong ke tracking cho trang admin. Chi ADMIN (SecurityConfig chan /api/admin/**). */
@RestController
@RequestMapping("/api/admin/tracking")
public class AdminTrackingController {

    private final TrackingService service;

    public AdminTrackingController(TrackingService service) {
        this.service = service;
    }

    /** days = so ngay gan day (0 = tat ca). */
    @GetMapping("/summary")
    public SummaryResponse summary(@RequestParam(defaultValue = "0") int days) {
        return service.summary(Math.max(days, 0));
    }

    /** Su kien gan day, loc theo ten (de trong = tat ca), toi da 200. */
    @GetMapping("/events")
    public List<EventDto> events(@RequestParam(defaultValue = "") String name, @RequestParam(defaultValue = "50") int size) {
        return service.recent(name, size);
    }

    /** Tao du lieu gia lap de demo. */
    @PostMapping("/demo")
    public Map<String, Integer> demo() {
        return Map.of("created", service.seedDemo());
    }

    /** Xoa toan bo su kien tracking. */
    @DeleteMapping
    public ResponseEntity<Void> clear() {
        service.clearAll();
        return ResponseEntity.noContent().build();
    }
}
