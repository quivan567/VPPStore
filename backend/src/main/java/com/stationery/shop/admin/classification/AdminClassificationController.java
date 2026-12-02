package com.stationery.shop.admin.classification;

import com.stationery.shop.admin.classification.AdminClassificationService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/classifications")
public class AdminClassificationController {
    private final AdminClassificationService service;

    public AdminClassificationController(AdminClassificationService service) {
        this.service = service;
    }

    @GetMapping
    public ClassificationOptions options() {
        return service.options();
    }

    @PostMapping("/subcategories")
    @ResponseStatus(HttpStatus.CREATED)
    public SubcategoryOption createSubcategory(@Valid @RequestBody SubcategoryRequest body) {
        return service.createSubcategory(body);
    }

    @PostMapping("/brands")
    @ResponseStatus(HttpStatus.CREATED)
    public BrandOption createBrand(@Valid @RequestBody BrandRequest body) {
        return service.createBrand(body);
    }

    @PutMapping("/subcategories/{id}/brands")
    public SubcategoryOption assignBrands(@PathVariable Long id, @Valid @RequestBody BrandAssignments body) {
        return service.assignBrands(id, body);
    }
}
