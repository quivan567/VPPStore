package com.stationery.shop.admin.category;

import com.stationery.shop.admin.category.AdminCategoryDtos.CategoryRequest;
import com.stationery.shop.catalog.CatalogDtos.CategoryDto;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Category;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.SubcategoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminCategoryService {

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final SubcategoryRepository subcategories;

    public AdminCategoryService(CategoryRepository categories, ProductRepository products, SubcategoryRepository subcategories) {
        this.categories = categories;
        this.products = products;
        this.subcategories = subcategories;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> list(String q) {
        String query = q == null ? "" : q.trim().toLowerCase();
        return categories.findAllByOrderByIdAsc().stream()
                .filter(c -> query.isEmpty()
                        || c.getName().toLowerCase().contains(query)
                        || (c.getDescription() != null && c.getDescription().toLowerCase().contains(query)))
                .map(c -> CategoryDto.from(c, products.countByCategoryId(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryDto get(Long id) {
        Category c = categories.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy loại sản phẩm"));
        return CategoryDto.from(c, products.countByCategoryId(id));
    }

    @Transactional
    public CategoryDto create(CategoryRequest req) {
        if (categories.existsByNameIgnoreCase(req.name().trim())) {
            throw ApiException.field(HttpStatus.CONFLICT, "name", "Tên loại sản phẩm đã tồn tại");
        }
        Category c = new Category();
        c.setName(req.name().trim());
        c.setDescription(blankToNull(req.description()));
        c.setStatus(req.status() == null || req.status());
        categories.save(c);
        return CategoryDto.from(c, 0L);
    }

    @Transactional
    public CategoryDto update(Long id, CategoryRequest req) {
        Category c = categories.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy loại sản phẩm"));
        String name = req.name().trim();
        if (categories.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw ApiException.field(HttpStatus.CONFLICT, "name", "Tên loại sản phẩm đã tồn tại");
        }
        c.setName(name);
        c.setDescription(blankToNull(req.description()));
        if (req.status() != null) {
            c.setStatus(req.status());
        }
        categories.save(c);
        return CategoryDto.from(c, products.countByCategoryId(id));
    }

    @Transactional
    public CategoryDto setStatus(Long id, boolean status) {
        Category c = categories.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy loại sản phẩm"));
        c.setStatus(status);
        categories.save(c);
        return CategoryDto.from(c, products.countByCategoryId(id));
    }

    @Transactional
    public void delete(Long id) {
        Category c = categories.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy loại sản phẩm"));
        if (products.countByCategoryId(id) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Không thể xóa loại còn sản phẩm. Hãy ẩn loại thay vì xóa.");
        }
        if (subcategories.existsByCategoryId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Danh mục còn danh mục con. Bạn có thể ẩn danh mục này.");
        }
        categories.delete(c);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
