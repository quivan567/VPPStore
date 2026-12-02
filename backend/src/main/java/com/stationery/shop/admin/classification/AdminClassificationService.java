package com.stationery.shop.admin.classification;

import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Brand;
import com.stationery.shop.entity.Subcategory;
import com.stationery.shop.repository.BrandRepository;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.SubcategoryRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class AdminClassificationService {
    private final SubcategoryRepository subcategories;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ProductRepository products;

    public AdminClassificationService(SubcategoryRepository subcategories, CategoryRepository categories,
                                      BrandRepository brands, ProductRepository products) {
        this.subcategories = subcategories;
        this.categories = categories;
        this.brands = brands;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public ClassificationOptions options() {
        return new ClassificationOptions(
                subcategories.findAllByOrderByCategoryIdAscNameAsc().stream().map(SubcategoryOption::from).toList(),
                brands.findAllByOrderByNameAsc().stream().map(BrandOption::from).toList()
        );
    }

    @Transactional
    public SubcategoryOption createSubcategory(SubcategoryRequest body) {
        var parent = categories.findById(body.categoryId()).orElseThrow(() ->
                ApiException.field(HttpStatus.BAD_REQUEST, "categoryId", "Danh mục chính không tồn tại"));
        Subcategory child = new Subcategory();
        child.setCategory(parent);
        child.setName(body.name().strip());
        try {
            return SubcategoryOption.from(subcategories.saveAndFlush(child));
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.CONFLICT, "name", "Không thể thêm danh mục con. Hãy kiểm tra tên đã tồn tại.");
        }
    }

    @Transactional
    public BrandOption createBrand(BrandRequest body) {
        Brand brand = new Brand();
        brand.setName(body.name().strip());
        try {
            return BrandOption.from(brands.saveAndFlush(brand));
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.CONFLICT, "name", "Nhãn hàng này đã tồn tại");
        }
    }

    @Transactional
    public SubcategoryOption assignBrands(Long id, BrandAssignments body) {
        Subcategory child = subcategories.findForUpdate(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục con"));
        Set<Long> ids = new HashSet<>(body.brandIds());
        List<Brand> selected = brands.findAllById(ids);
        if (selected.size() != ids.size()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "brandIds", "Có nhãn hàng không tồn tại");
        }
        for (Brand brand : child.getBrands()) {
            if (!ids.contains(brand.getId()) && products.existsBySubcategoryIdAndBrandRefId(id, brand.getId())) {
                throw ApiException.field(HttpStatus.CONFLICT, "brandIds",
                        "Nhãn " + brand.getName() + " đang được sản phẩm sử dụng trong danh mục con này");
            }
        }
        child.getBrands().clear();
        child.getBrands().addAll(selected);
        return SubcategoryOption.from(child);
    }

    public record SubcategoryRequest(@NotNull @Positive Long categoryId, @NotBlank @Size(max = 80) String name) {}
    public record BrandRequest(@NotBlank @Size(max = 80) String name) {}
    public record BrandAssignments(@NotNull List<@NotNull @Positive Long> brandIds) {}
    public record ClassificationOptions(List<SubcategoryOption> subcategories, List<BrandOption> brands) {}
    public record BrandOption(Long id, String name) {
        static BrandOption from(Brand brand) {
            return new BrandOption(brand.getId(), brand.getName());
        }
    }
    public record SubcategoryOption(Long id, Long categoryId, String name, List<BrandOption> brands) {
        static SubcategoryOption from(Subcategory child) {
            return new SubcategoryOption(child.getId(), child.getCategory().getId(), child.getName(),
                    child.getBrands().stream().map(BrandOption::from).sorted(Comparator.comparing(BrandOption::name)).toList());
        }
    }
}
