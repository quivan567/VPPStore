package com.stationery.shop.promotion;

import com.stationery.shop.promotion.PromotionDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/promotions")
public class AdminPromotionController {

    private final PromotionService promotions;

    public AdminPromotionController(PromotionService promotions) {
        this.promotions = promotions;
    }

    @GetMapping
    public List<CampaignResponse> list() {
        return promotions.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CampaignResponse create(@Valid @RequestBody CampaignRequest request) {
        return promotions.save(null, request);
    }

    @PutMapping("/{id}")
    public CampaignResponse update(@PathVariable Long id, @Valid @RequestBody CampaignRequest request) {
        return promotions.save(id, request);
    }

    @PatchMapping("/{id}/status")
    public CampaignResponse status(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        return promotions.setEnabled(id, request.enabled());
    }
}
