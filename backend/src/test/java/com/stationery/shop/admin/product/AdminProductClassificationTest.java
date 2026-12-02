package com.stationery.shop.admin.product;

import com.stationery.shop.admin.product.AdminProductDtos.ProductRequest;
import com.stationery.shop.chatbot.ProductIndexer;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Brand;
import com.stationery.shop.entity.Category;
import com.stationery.shop.entity.Subcategory;
import com.stationery.shop.repository.BrandRepository;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.OrderItemRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.SubcategoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminProductClassificationTest {
    @Mock ProductRepository products;
    @Mock CategoryRepository categories;
    @Mock OrderItemRepository orderItems;
    @Mock ProductIndexer indexer;
    @Mock SubcategoryRepository subcategories;
    @Mock BrandRepository brands;
    @InjectMocks AdminProductService service;

    private final Category pens = new Category();
    private final Subcategory pencils = new Subcategory();
    private final Brand pentel = new Brand();

    @BeforeEach
    void setUp() {
        pens.setId(1L);
        pens.setName("Bút viết");
        pencils.setId(2L);
        pencils.setName("Bút chì");
        pencils.setCategory(pens);
        pentel.setId(3L);
        pentel.setName("Pentel");
        when(categories.findById(1L)).thenReturn(Optional.of(pens));
        when(subcategories.findForUpdate(2L)).thenReturn(Optional.of(pencils));
    }

    @Test
    void savesSelectedIdsAndNamesForTheStorefront() {
        pencils.getBrands().add(pentel);
        when(brands.findById(3L)).thenReturn(Optional.of(pentel));
        var created = service.create(request());

        assertEquals(2L, created.subcategoryId());
        assertEquals(3L, created.brandId());
        assertEquals("Bút chì", created.productType());
        assertEquals("Pentel", created.brand());
        verify(products).save(any());
    }

    @Test
    void rejectsSubcategoryFromAnotherParent() {
        Category paper = new Category();
        paper.setId(4L);
        pencils.setCategory(paper);

        ApiException failure = assertThrows(ApiException.class, () -> service.create(request()));
        assertTrue(failure.getErrors().containsKey("subcategoryId"));
        verify(products, never()).save(any());
    }

    @Test
    void rejectsBrandOutsideSelectedSubcategory() {
        when(brands.findById(3L)).thenReturn(Optional.of(pentel));

        ApiException failure = assertThrows(ApiException.class, () -> service.create(request()));
        assertTrue(failure.getErrors().containsKey("brandId"));
        verify(products, never()).save(any());
    }

    private ProductRequest request() {
        return new ProductRequest("Bút chì thử nghiệm", null, BigDecimal.valueOf(9000), 10,
                null, pens.getId(), false, null, null, null, pencils.getId(), pentel.getId());
    }
}
