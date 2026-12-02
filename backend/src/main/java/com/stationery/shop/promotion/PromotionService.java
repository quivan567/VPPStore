package com.stationery.shop.promotion;

import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Product;
import com.stationery.shop.promotion.PromotionDtos.*;
import com.stationery.shop.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PromotionService {

    private final PromotionRepository campaigns;
    private final ProductRepository products;

    public PromotionService(PromotionRepository campaigns, ProductRepository products) {
        this.campaigns = campaigns;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<CampaignResponse> list() {
        Instant now = Instant.now();
        return campaigns.findAllByOrderByIdDesc().stream().map(c -> response(c, now)).toList();
    }

    @Transactional
    public CampaignResponse save(Long id, CampaignRequest request) {
        if (!request.startsAt().isBefore(request.endsAt())) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "endsAt", "Thời gian kết thúc phải sau thời gian bắt đầu");
        }
        var requested = new LinkedHashMap<Long, ItemRequest>();
        for (ItemRequest item : request.items()) {
            if (requested.putIfAbsent(item.productId(), item) != null) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "items", "Mỗi sản phẩm chỉ được chọn một lần");
            }
        }

        PromotionCampaign campaign = id == null ? new PromotionCampaign() : findForUpdate(id);
        var selected = products.findAllById(requested.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        var existing = campaign.items.stream().collect(Collectors.toMap(item -> item.product.getId(), Function.identity()));
        boolean sameDiscount = Objects.equals(campaign.discountPercent, request.discountPercent());

        campaign.name = request.name().trim();
        campaign.startsAt = request.startsAt();
        campaign.endsAt = request.endsAt();
        campaign.enabled = request.enabled();
        campaign.discountPercent = request.discountPercent();
        campaign.items.removeIf(item -> !requested.containsKey(item.product.getId()));

        for (ItemRequest item : requested.values()) {
            Product product = selected.get(item.productId());
            if (product == null) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "items", "Sản phẩm #" + item.productId() + " không còn tồn tại");
            }
            PromotionItem offer = existing.get(item.productId());
            boolean customPrice = !Boolean.FALSE.equals(item.customPrice());
            boolean samePrice = offer != null && item.salePrice() != null && offer.salePrice.compareTo(item.salePrice()) == 0;
            BigDecimal salePrice = item.salePrice();
            if (!customPrice) {
                if (request.discountPercent() == null) {
                    throw ApiException.field(HttpStatus.BAD_REQUEST, "discountPercent", "Nhập mức giảm chung cho sản phẩm áp dụng");
                }
                boolean keepSavedPrice = sameDiscount && samePrice && Boolean.FALSE.equals(offer.customPrice);
                if (!keepSavedPrice) {
                    if (product.getPrice().compareTo(BigDecimal.ONE) <= 0) {
                        throw ApiException.field(HttpStatus.BAD_REQUEST, "items",
                                "Giá bán thường của " + product.getName() + " quá thấp để giảm thêm");
                    }
                    salePrice = product.getPrice().multiply(BigDecimal.valueOf(100L - request.discountPercent()))
                            .divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN).max(BigDecimal.ONE);
                    if (item.salePrice() != null && item.salePrice().compareTo(salePrice) != 0) {
                        throw ApiException.field(HttpStatus.CONFLICT, "items",
                                "Giá bán thường của " + product.getName() + " đã thay đổi. Mở lại sự kiện để cập nhật giá.");
                    }
                }
            } else if (salePrice == null) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "items", "Nhập giá riêng cho " + product.getName());
            }
            boolean unchangedPrice = offer != null && offer.salePrice.compareTo(salePrice) == 0;
            if (!unchangedPrice && salePrice.compareTo(product.getPrice()) >= 0) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "items",
                        "Giá khuyến mãi phải thấp hơn giá bán hiện tại của " + product.getName());
            }
            if (offer == null) {
                offer = new PromotionItem();
                offer.campaign = campaign;
                offer.product = product;
                campaign.items.add(offer);
            }
            offer.salePrice = salePrice;
            offer.customPrice = customPrice;
        }
        return response(campaigns.save(campaign), Instant.now());
    }

    @Transactional
    public CampaignResponse setEnabled(Long id, boolean enabled) {
        PromotionCampaign campaign = findForUpdate(id);
        campaign.enabled = enabled;
        return response(campaign, Instant.now());
    }

    private PromotionCampaign findForUpdate(Long id) {
        return campaigns.findForUpdate(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện khuyến mãi"));
    }

    private CampaignResponse response(PromotionCampaign campaign, Instant now) {
        var items = campaign.items.stream().map(item -> new ItemResponse(item.product.getId(),
                item.product.getName(), item.product.getPrice(), item.salePrice,
                !Boolean.FALSE.equals(item.customPrice))).toList();
        return new CampaignResponse(campaign.id, campaign.name, campaign.startsAt, campaign.endsAt,
                campaign.enabled, campaign.statusAt(now), campaign.discountPercent, items);
    }
}
