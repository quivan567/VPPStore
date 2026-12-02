package com.stationery.shop.promotion;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class PromotionDtos {
    private PromotionDtos() {}

    public record ItemRequest(@NotNull @Positive Long productId,
                              @Positive @Digits(integer = 12, fraction = 0) BigDecimal salePrice,
                              Boolean customPrice) {}

    public record CampaignRequest(@NotBlank @Size(max = 150) String name,
                                  @NotNull Instant startsAt, @NotNull Instant endsAt,
                                  @NotNull Boolean enabled,
                                  @Min(1) @Max(99) Integer discountPercent,
                                  @NotEmpty List<@NotNull @Valid ItemRequest> items) {}

    public record StatusRequest(@NotNull Boolean enabled) {}

    public record ItemResponse(Long productId, String name, BigDecimal basePrice, BigDecimal salePrice,
                               boolean customPrice) {}

    public record CampaignResponse(Long id, String name, Instant startsAt, Instant endsAt, boolean enabled,
                                   String status, Integer discountPercent, List<ItemResponse> items) {}
}
