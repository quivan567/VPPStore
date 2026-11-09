package com.stationery.shop.controller;

import com.stationery.shop.dto.CatalogDtos.CategoryDto;
import com.stationery.shop.dto.CatalogDtos.PageResponse;
import com.stationery.shop.dto.CatalogDtos.ProductDto;
import com.stationery.shop.service.CatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * API cong khai (guest/customer): xem va tim kiem san pham, loai san pham.
 * Cac thanh vien khac mo rong them (admin CRUD...) trong package rieng.
 */
@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    /** sort: newest (mac dinh) | price_asc | price_desc | name */
    @GetMapping("/products")
    public PageResponse<ProductDto> products(@RequestParam(defaultValue = "") String q,
                                             @RequestParam(required = false) Long categoryId,
                                             @RequestParam(defaultValue = "newest") String sort,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "12") int size) {
        return catalogService.searchProducts(q, categoryId, sort, page, size);
    }

    @GetMapping("/products/{id}")
    public ProductDto product(@PathVariable Long id) {
        return catalogService.getProduct(id);
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return catalogService.listCategories();
    }
}
