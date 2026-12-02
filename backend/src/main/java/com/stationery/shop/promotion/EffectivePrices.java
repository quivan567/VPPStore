package com.stationery.shop.promotion;

import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.ProductRepository.ProductPrice;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

public final class EffectivePrices {

    private EffectivePrices() {}

    public static Map<Long, BigDecimal> load(ProductRepository products, Collection<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        return products.findEffectivePrices(ids, Instant.now()).stream()
                .collect(Collectors.toMap(ProductPrice::getProductId, ProductPrice::getEffectivePrice));
    }
}
