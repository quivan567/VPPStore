package com.stationery.shop.admin.product;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class AdminProductDtos {

    private AdminProductDtos() {
    }

    public record ProductRequest(
            @NotBlank(message = "Vui lòng nhập tên sản phẩm")
            @Size(max = 200, message = "Tên sản phẩm tối đa 200 ký tự")
            String name,
            @Size(max = 2000, message = "Mô tả tối đa 2000 ký tự")
            String description,
            @NotNull(message = "Vui lòng nhập giá bán")
            @DecimalMin(value = "1", message = "Giá bán phải lớn hơn 0")
            BigDecimal price,
            @NotNull(message = "Vui lòng nhập số lượng tồn")
            @Min(value = 0, message = "Số lượng tồn phải là số nguyên không âm")
            Integer quantity,
            @Size(max = 500, message = "Đường dẫn ảnh tối đa 500 ký tự")
            String imageUrl,
            @NotNull(message = "Vui lòng chọn loại sản phẩm")
            Long categoryId,
            Boolean status
    ) {
    }

    public record StatusRequest(@NotNull(message = "Vui lòng chọn trạng thái") Boolean status) {
    }

    public record StockAdjustRequest(
            @NotBlank(message = "Vui lòng chọn kiểu điều chỉnh") String type,
            @NotNull(message = "Vui lòng nhập số lượng")
            @Min(value = 1, message = "Số lượng điều chỉnh phải từ 1")
            Integer quantity,
            @Size(max = 500) String reason
    ) {
    }

    public record ProductStatsResponse(
            long totalProducts,
            long activeProducts,
            long lowStockProducts,
            long outOfStockProducts
    ) {
    }
}
