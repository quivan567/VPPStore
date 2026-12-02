package com.stationery.shop.catalog;

import com.stationery.shop.catalog.CatalogDtos.CategoryDto;
import com.stationery.shop.catalog.CatalogDtos.ClassificationDto;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.catalog.CatalogDtos.ProductDto;
import com.stationery.shop.catalog.CatalogDtos.PromotionDto;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * API cong khai (guest/customer): xem va tim kiem san pham, loai san pham.
 * Cac thanh vien khac mo rong them (admin CRUD...) trong package rieng.
 */
@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
public class CatalogController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public CatalogController(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/products")
    public PageResponse<ProductDto> products(@RequestParam(defaultValue = "") String q,
                                             @RequestParam(required = false) Long categoryId,
                                             @RequestParam(defaultValue = "") String productType,
                                             @RequestParam(defaultValue = "false") boolean onSale,
                                             @RequestParam(required = false, name = "brand") List<String> brands,
                                             @RequestParam(defaultValue = "newest") String sort,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "12") int size,
                                             @RequestParam(required = false) BigDecimal minPrice,
                                             @RequestParam(required = false) BigDecimal maxPrice,
                                             @RequestParam(defaultValue = "false") boolean inStock) {
        if ((minPrice != null && minPrice.signum() < 0)
                || (maxPrice != null && maxPrice.signum() < 0)
                || (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khoang gia khong hop le");
        }
        Sort newest = Sort.by(Sort.Order.desc("id"));
        Sort order = switch (sort) {
            case "name" -> Sort.by(Sort.Order.asc("name")).and(newest);
            case "name_desc" -> Sort.by(Sort.Order.desc("name")).and(newest);
            case "oldest" -> Sort.by(Sort.Order.asc("id"));
            default -> newest;
        };
        int safeSize = Math.min(Math.max(size, 1), 60);
        boolean filterBrands = brands != null && !brands.isEmpty();
        var result = productRepository.search(q.trim(), categoryId, productType.trim(), onSale, filterBrands,
                filterBrands ? brands : List.of(""), minPrice, maxPrice, inStock, "best_selling".equals(sort), sort, Instant.now(),
                PageRequest.of(Math.max(page, 0), safeSize, order));
        return PageResponse.of(result, row -> ProductDto.from(row.getProduct(), row.getEffectivePrice()));
    }

    @GetMapping("/products/classifications")
    public List<ClassificationDto> classifications(@RequestParam(defaultValue = "false") boolean onSale) {
        return productRepository.findPublicClassifications(onSale, Instant.now());
    }

    @GetMapping("/products/{id}")
    public ProductDto product(@PathVariable Long id) {
        return productRepository.findActivePricedProduct(id, Instant.now())
                .map(row -> ProductDto.from(row.getProduct(), row.getEffectivePrice(),
                        row.getPromotionEndsAt() == null ? null : new PromotionDto(row.getPromotionName(), row.getPromotionEndsAt())))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Khong tim thay san pham"));
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return categoryRepository.findByStatusTrueOrderByIdAsc().stream().map(CategoryDto::from).toList();
    }
}
