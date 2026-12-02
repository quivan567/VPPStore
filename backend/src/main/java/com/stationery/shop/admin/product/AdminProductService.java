package com.stationery.shop.admin.product;

import com.stationery.shop.admin.product.AdminProductDtos.ProductRequest;
import com.stationery.shop.admin.product.AdminProductDtos.ProductStatsResponse;
import com.stationery.shop.admin.product.AdminProductDtos.StockAdjustRequest;
import com.stationery.shop.catalog.CatalogDtos.ClassificationDto;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.catalog.CatalogDtos.ProductDto;
import com.stationery.shop.chatbot.ProductIndexer;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Category;
import com.stationery.shop.entity.Brand;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.Subcategory;
import com.stationery.shop.repository.BrandRepository;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.OrderItemRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.SubcategoryRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminProductService {

    public static final int LOW_STOCK_THRESHOLD = 20;

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final OrderItemRepository orderItems;
    private final ProductIndexer indexer;
    private final SubcategoryRepository subcategories;
    private final BrandRepository brands;

    public AdminProductService(ProductRepository products, CategoryRepository categories,
                               OrderItemRepository orderItems, ProductIndexer indexer,
                               SubcategoryRepository subcategories, BrandRepository brands) {
        this.products = products;
        this.categories = categories;
        this.orderItems = orderItems;
        this.indexer = indexer;
        this.subcategories = subcategories;
        this.brands = brands;
    }

    @Transactional(readOnly = true)
    public ProductStatsResponse stats() {
        return new ProductStatsResponse(
                products.count(),
                products.countByStatus(true),
                products.countByQuantityGreaterThanAndQuantityLessThanEqual(0, LOW_STOCK_THRESHOLD),
                products.countByQuantity(0)
        );
    }

    @Transactional(readOnly = true)
    public List<ClassificationDto> classifications() {
        return products.findAdminClassifications();
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> list(String q, Long categoryId, Boolean status, String stock,
                                         BigDecimal minPrice, BigDecimal maxPrice, String sort,
                                         int page, int size) {
        String query = q == null ? "" : q.trim();
        Long qId = null;
        String digits = query.toLowerCase().startsWith("sp-") ? query.substring(3).trim() : query;
        if (digits.matches("\\d+")) {
            try {
                qId = Long.parseLong(digits);
            } catch (NumberFormatException ignored) {
                qId = null;
            }
        }
        String stockFilter = normalizeStock(stock);
        var result = products.searchAdmin(query, qId, categoryId, status, stockFilter, LOW_STOCK_THRESHOLD,
                minPrice, maxPrice, PageRequest.of(Math.max(page, 0), clampSize(size), resolveSort(sort)));
        return PageResponse.of(result, ProductDto::from);
    }

    @Transactional(readOnly = true)
    public ProductDto get(Long id) {
        return products.findByIdWithCategory(id)
                .map(ProductDto::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    @Transactional
    public ProductDto create(ProductRequest req) {
        Product p = new Product();
        apply(p, req);
        products.save(p);
        indexer.reindexAsync();
        return ProductDto.from(products.findByIdWithCategory(p.getId()).orElse(p));
    }

    @Transactional
    public ProductDto update(Long id, ProductRequest req) {
        Product p = products.findByIdWithCategory(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        apply(p, req);
        products.save(p);
        indexer.reindexAsync();
        return ProductDto.from(p);
    }

    @Transactional
    public ProductDto setStatus(Long id, boolean status) {
        Product p = products.findByIdWithCategory(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        p.setStatus(status);
        products.save(p);
        indexer.reindexAsync();
        return ProductDto.from(p);
    }

    @Transactional
    public ProductDto adjustStock(Long id, StockAdjustRequest req) {
        Product p = products.findByIdWithCategory(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        String type = req.type().trim().toUpperCase();
        int qty = req.quantity();
        if ("INCREASE".equals(type) || "INC".equals(type) || "PLUS".equals(type)) {
            p.setQuantity(p.getQuantity() + qty);
        } else if ("DECREASE".equals(type) || "DEC".equals(type) || "MINUS".equals(type)) {
            if (qty > p.getQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Không thể giảm quá số tồn hiện tại (" + p.getQuantity() + ")");
            }
            p.setQuantity(p.getQuantity() - qty);
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Kiểu điều chỉnh không hợp lệ (INCREASE | DECREASE)");
        }
        products.save(p);
        indexer.reindexAsync();
        return ProductDto.from(p);
    }

    @Transactional
    public void delete(Long id) {
        Product p = products.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        if (orderItems.existsByProductId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Không thể xóa sản phẩm đã có trong đơn hàng. Hãy ẩn sản phẩm thay vì xóa.");
        }
        products.delete(p);
        indexer.reindexAsync();
    }

    private void apply(Product p, ProductRequest req) {
        Category category = categories.findById(req.categoryId())
                .orElseThrow(() -> ApiException.field(HttpStatus.BAD_REQUEST, "categoryId",
                        "Loại sản phẩm không tồn tại"));
        p.setName(req.name().trim());
        p.setDescription(blankToNull(req.description()));
        p.setPrice(req.price());
        BigDecimal originalPrice = req.originalPrice();
        if (originalPrice != null) {
            if (originalPrice.signum() > 0 && originalPrice.compareTo(req.price()) <= 0) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "originalPrice", "Giá gốc phải cao hơn giá bán");
            }
            p.setOriginalPrice(originalPrice.signum() == 0 ? null : originalPrice);
        } else if (p.getOriginalPrice() != null && p.getOriginalPrice().compareTo(req.price()) <= 0) {
            p.setOriginalPrice(null);
        }
        p.setQuantity(req.quantity());
        p.setImageUrl(blankToNull(req.imageUrl()));
        applyClassification(p, category, req);
        p.setCategory(category);
        if (req.status() != null) {
            p.setStatus(req.status());
        } else if (p.getId() == null) {
            p.setStatus(true);
        }
    }

    private void applyClassification(Product product, Category category, ProductRequest req) {
        boolean sameCategory = product.getCategory() != null && category.getId().equals(product.getCategory().getId());
        boolean managedRequest = req.subcategoryId() != null || req.brandId() != null;
        if (!managedRequest && sameCategory && req.productType() == null && req.brand() == null) return;

        Subcategory child = managedRequest
                ? childById(req.subcategoryId())
                : childByName(category.getId(), req.productType() != null ? req.productType() : sameCategory ? product.getProductType() : null);
        if (child != null && !category.getId().equals(child.getCategory().getId())) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "subcategoryId", "Danh mục con không thuộc danh mục chính đã chọn");
        }
        if (managedRequest && child == null && (!sameCategory || product.getSubcategory() != null)) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "subcategoryId", "Vui lòng chọn danh mục con");
        }
        Brand brand = managedRequest
                ? brandById(req.brandId())
                : brandByName(req.brand() != null ? req.brand() : sameCategory ? product.getBrand() : null);
        if (brand != null) {
            boolean matching = child != null && child.getBrands().stream().anyMatch(item -> item.getId().equals(brand.getId()));
            boolean legacy = child == null && sameCategory && product.getSubcategory() == null
                    && product.getBrandRef() != null && brand.getId().equals(product.getBrandRef().getId());
            if (!matching && !legacy) {
                throw ApiException.field(HttpStatus.BAD_REQUEST, "brandId", "Nhãn hàng chưa được gán cho danh mục con đã chọn");
            }
        }
        product.setSubcategory(child);
        product.setProductType(child == null ? null : child.getName());
        product.setBrandRef(brand);
        product.setBrand(brand == null ? null : brand.getName());
    }

    private Subcategory childById(Long id) {
        return id == null || id == 0 ? null : subcategories.findForUpdate(id).orElseThrow(() ->
                ApiException.field(HttpStatus.BAD_REQUEST, "subcategoryId", "Danh mục con không tồn tại"));
    }

    private Subcategory childByName(Long categoryId, String value) {
        String name = blankToNull(value);
        if (name == null) return null;
        Long id = subcategories.findByCategoryIdAndName(categoryId, name).orElseThrow(() ->
                ApiException.field(HttpStatus.BAD_REQUEST, "productType", "Danh mục con chưa được tạo")).getId();
        return childById(id);
    }

    private Brand brandById(Long id) {
        return id == null || id == 0 ? null : brands.findById(id).orElseThrow(() ->
                ApiException.field(HttpStatus.BAD_REQUEST, "brandId", "Nhãn hàng không tồn tại"));
    }

    private Brand brandByName(String value) {
        String name = blankToNull(value);
        return name == null ? null : brands.findByName(name).orElseThrow(() ->
                ApiException.field(HttpStatus.BAD_REQUEST, "brand", "Nhãn hàng chưa được tạo"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String normalizeStock(String stock) {
        if (stock == null || stock.isBlank()) return null;
        return switch (stock.trim().toUpperCase()) {
            case "IN_STOCK", "IN", "AVAILABLE" -> "IN_STOCK";
            case "LOW", "LOW_STOCK" -> "LOW";
            case "OUT", "OUT_OF_STOCK", "EMPTY" -> "OUT";
            default -> null;
        };
    }

    private static Sort resolveSort(String sort) {
        if (sort == null || sort.isBlank() || "newest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        }
        return switch (sort.toLowerCase()) {
            case "oldest" -> Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id"));
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.asc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"));
            case "name", "name_asc" -> Sort.by(Sort.Order.asc("name"));
            case "stock_asc" -> Sort.by(Sort.Order.asc("quantity"), Sort.Order.asc("id"));
            case "stock_desc" -> Sort.by(Sort.Order.desc("quantity"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
    }

    private static int clampSize(int size) {
        if (size < 1) return 10;
        return Math.min(size, 100);
    }
}
