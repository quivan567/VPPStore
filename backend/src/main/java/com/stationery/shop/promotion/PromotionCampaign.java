package com.stationery.shop.promotion;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "promotion_campaigns")
public class PromotionCampaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(nullable = false, length = 150)
    String name;

    @Column(name = "starts_at", nullable = false)
    Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    Instant endsAt;

    @Column(nullable = false)
    boolean enabled;

    @Column(name = "discount_percent")
    Integer discountPercent;

    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    List<PromotionItem> items = new ArrayList<>();

    String statusAt(Instant now) {
        if (!enabled) return "PAUSED";
        if (now.isBefore(startsAt)) return "SCHEDULED";
        return now.isBefore(endsAt) ? "ACTIVE" : "ENDED";
    }
}
