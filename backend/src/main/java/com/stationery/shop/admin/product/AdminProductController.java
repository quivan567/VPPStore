package com.stationery.shop.admin.product;

import com.stationery.shop.admin.product.AdminProductDtos.ProductRequest;
import com.stationery.shop.admin.product.AdminProductDtos.ProductStatsResponse;
import com.stationery.shop.admin.product.AdminProductDtos.StatusRequest;
import com.stationery.shop.admin.product.AdminProductDtos.StockAdjustRequest;
import com.stationery.shop.catalog.CatalogDtos.ClassificationDto;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.catalog.CatalogDtos.ProductDto;
import com.stationery.shop.catalog.ProductImageStorage;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private final AdminProductService productService;
    private final ProductImageStorage images;

    public AdminProductController(AdminProductService productService, ProductImageStorage images) {
        this.productService = productService;
        this.images = images;
    }

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public java.util.Map<String, String> upload(@RequestParam("file") MultipartFile file) {
        return java.util.Map.of("url", images.save(file));
    }

    @GetMapping("/stats")
    public ProductStatsResponse stats() {
        return productService.stats();
    }

    @GetMapping("/classifications")
    public List<ClassificationDto> classifications() {
        return productService.classifications();
    }

    @GetMapping
    public PageResponse<ProductDto> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Boolean status,
            @RequestParam(required = false) String stock,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return productService.list(q, categoryId, status, stock, minPrice, maxPrice, sort, page, size);
    }

    @GetMapping("/{id}")
    public ProductDto get(@PathVariable Long id) {
        return productService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto create(@Valid @RequestBody ProductRequest body) {
        return productService.create(body);
    }

    @PutMapping("/{id}")
    public ProductDto update(@PathVariable Long id, @Valid @RequestBody ProductRequest body) {
        return productService.update(id, body);
    }

    @PatchMapping("/{id}/status")
    public ProductDto setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest body) {
        return productService.setStatus(id, body.status());
    }

    @PatchMapping("/{id}/stock")
    public ProductDto adjustStock(@PathVariable Long id, @Valid @RequestBody StockAdjustRequest body) {
        return productService.adjustStock(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        productService.delete(id);
    }
}
