package com.stationery.shop.admin.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AdminCategoryDtos {

    private AdminCategoryDtos() {
    }

    public record CategoryRequest(
            @NotBlank(message = "Vui lòng nhập tên loại sản phẩm")
            @Size(max = 100, message = "Tên loại tối đa 100 ký tự")
            String name,
            @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
            String description,
            Boolean status
    ) {
    }

    public record StatusRequest(@NotNull(message = "Vui lòng chọn trạng thái") Boolean status) {
    }
}
