package com.stationery.shop.admin.dashboard;

import com.stationery.shop.admin.dashboard.DashboardDtos.DashboardResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/admin/dashboard - chi ADMIN (chan boi SecurityConfig: /api/admin/** hasRole ADMIN). */
@RestController
@RequestMapping("/api/admin/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping
    public DashboardResponse dashboard() {
        return service.build();
    }
}
