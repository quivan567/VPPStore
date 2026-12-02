package com.stationery.shop.promotion;

import com.stationery.shop.entity.Product;
import jakarta.persistence.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import java.math.BigDecimal;

@Entity
@Table(name = "promotion_products",
        uniqueConstraints = @UniqueConstraint(name = "uk_promotion_product", columnNames = {"campaign_id", "product_id"}),
        indexes = @Index(name = "idx_promotion_product", columnList = "product_id"))
public class PromotionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    PromotionCampaign campaign;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    Product product;

    @Column(name = "sale_price", nullable = false, precision = 12, scale = 0)
    BigDecimal salePrice;

    @Column(name = "custom_price")
    Boolean customPrice;
}
