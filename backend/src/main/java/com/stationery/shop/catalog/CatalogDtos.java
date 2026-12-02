package com.stationery.shop.catalog;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.stationery.shop.entity.Category;
import com.stationery.shop.entity.Product;
import org.springframework.data.domain.Page;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Function;

/** DTO tra ve cho frontend. Khop voi docs/api-contract.md. */
public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record ProductDto(Long id, String name, String description, BigDecimal price, int quantity,
                             String imageUrl, boolean status, Long categoryId, String categoryName,
                             LocalDateTime createdAt, LocalDateTime updatedAt, String brand, String productType,
                             BigDecimal originalPrice, Long subcategoryId, Long brandId,
                             @JsonInclude(JsonInclude.Include.NON_NULL) PromotionDto promotion) {

        public static ProductDto from(Product p) {
            return from(p, p.getPrice());
        }

        public static ProductDto from(Product p, BigDecimal effectivePrice) {
            return from(p, effectivePrice, null);
        }

        public static ProductDto from(Product p, BigDecimal effectivePrice, PromotionDto promotion) {
            BigDecimal original = p.getOriginalPrice();
            if (effectivePrice.compareTo(p.getPrice()) < 0) {
                original = original == null ? p.getPrice() : original.max(p.getPrice());
            }
            return new ProductDto(p.getId(), p.getName(), p.getDescription(), effectivePrice, p.getQuantity(),
                    p.getImageUrl(), p.isStatus(), p.getCategory().getId(), p.getCategory().getName(),
                    p.getCreatedAt(), p.getUpdatedAt(), p.getBrand(), p.getProductType(), original,
                    p.getSubcategory() == null ? null : p.getSubcategory().getId(),
                    p.getBrandRef() == null ? null : p.getBrandRef().getId(), promotion);
        }
    }

    public record PromotionDto(String name, Instant endsAt) {}

    public record ClassificationDto(Long categoryId, String brand, String productType) {}

    public record CategoryDto(Long id, String name, String description, boolean status, Long productCount) {

        public static CategoryDto from(Category c) {
            return from(c, null);
        }

        public static CategoryDto from(Category c, Long productCount) {
            return new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.isStatus(), productCount);
        }
    }

    /** page: bat dau tu 0. */
    public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

        public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
            return new PageResponse<>(page.getContent().stream().map(mapper).toList(), page.getNumber(),
                    page.getSize(), page.getTotalElements(), page.getTotalPages());
        }
    }
}
