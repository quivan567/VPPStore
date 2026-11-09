package com.stationery.shop.service;

import com.stationery.shop.dto.CatalogDtos.CategoryDto;
import com.stationery.shop.dto.CatalogDtos.PageResponse;
import com.stationery.shop.dto.CatalogDtos.ProductDto;
import com.stationery.shop.exception.ApiException;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Nghiep vu xem/tim san pham va loai san pham. Chuyen sang DTO ngay trong transaction
 * vi open-in-view=false (Product.category la lazy).
 */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    private static final int MAX_PAGE_SIZE = 60;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public CatalogService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    public PageResponse<ProductDto> searchProducts(String q, Long categoryId, String sort, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        var pageable = PageRequest.of(Math.max(page, 0), safeSize, toSort(sort));
        return PageResponse.of(productRepository.search(q.trim(), categoryId, pageable), ProductDto::from);
    }

    public ProductDto getProduct(Long id) {
        return productRepository.findActiveById(id)
                .map(ProductDto::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Khong tim thay san pham"));
    }

    public List<CategoryDto> listCategories() {
        return categoryRepository.findByStatusTrueOrderByIdAsc().stream().map(CategoryDto::from).toList();
    }

    /** sort: newest (mac dinh) | price_asc | price_desc | name */
    private static Sort toSort(String sort) {
        return switch (sort) {
            case "price_asc" -> Sort.by("price").ascending();
            case "price_desc" -> Sort.by("price").descending();
            case "name" -> Sort.by("name").ascending();
            default -> Sort.by("id").descending();
        };
    }
}
