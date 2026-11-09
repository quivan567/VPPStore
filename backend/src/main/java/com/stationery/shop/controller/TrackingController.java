package com.stationery.shop.controller;

import com.stationery.shop.dto.TrackingDtos.TrackRequest;
import com.stationery.shop.security.CurrentUser;
import com.stationery.shop.service.TrackingService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * POST /api/tracking - CONG KHAI (khach cung gui duoc). Luon tra 204; loi/ du lieu sai chi bi bo qua
 * de viec theo doi khong bao gio lam hong trai nghiem nguoi dung. userId lay tu session, khong tin client.
 */
@RestController
@RequestMapping("/api/tracking")
public class TrackingController {

    private static final Logger log = LoggerFactory.getLogger(TrackingController.class);

    private final TrackingService service;
    private final CurrentUser currentUser;

    public TrackingController(TrackingService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @PostMapping
    public ResponseEntity<Void> track(@RequestBody(required = false) TrackRequest request) {
        try {
            service.record(request, currentUser.id().orElse(null));
        } catch (Exception e) {
            log.warn("Không ghi được sự kiện tracking: {}", e.getMessage());
        }
        return ResponseEntity.noContent().build();
    }
}
