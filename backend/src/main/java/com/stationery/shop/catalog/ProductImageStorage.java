package com.stationery.shop.catalog;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.stationery.shop.config.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Luu anh san pham admin upload.
 * Neu cau hinh Cloudinary (CLOUDINARY_*) -> upload cloud, tra ve {@code secure_url}.
 * Neu khong -> luu local {@code app.upload.dir} (chi phu hop may local / disk ben).
 */
@Service
public class ProductImageStorage {

    private static final Logger log = LoggerFactory.getLogger(ProductImageStorage.class);

    private static final Map<String, String> TYPES = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "image/gif", "gif");

    private final Path dir;
    private final Cloudinary cloudinary;

    public ProductImageStorage(
            @Value("${app.upload.dir:./data/uploads}") String uploadDir,
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret) {
        this.dir = Path.of(uploadDir, "products").toAbsolutePath().normalize();
        if (!cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank()) {
            this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", cloudName.trim(),
                    "api_key", apiKey.trim(),
                    "api_secret", apiSecret.trim(),
                    "secure", true));
            log.info("Product images: Cloudinary ({})", cloudName.trim());
        } else {
            this.cloudinary = null;
            log.info("Product images: local directory {}", this.dir);
        }
    }

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Vui lòng chọn một file ảnh");
        }
        if (file.getSize() > 2 * 1024 * 1024) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Ảnh tối đa 2MB");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String ext = TYPES.get(contentType);
        if (ext == null) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Chỉ nhận JPG, PNG, WEBP hoặc GIF");
        }
        return cloudinary != null ? saveCloudinary(file) : saveLocal(file, ext);
    }

    private String saveCloudinary(MultipartFile file) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "folder", "vppstore/products",
                    "resource_type", "image"));
            Object url = result.get("secure_url");
            if (url == null || url.toString().isBlank()) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh");
            }
            return url.toString();
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Cloudinary upload failed: {}", e.toString());
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh");
        }
    }

    private String saveLocal(MultipartFile file, String ext) {
        String name = UUID.randomUUID() + "." + ext;
        try {
            Files.createDirectories(dir);
            file.transferTo(dir.resolve(name));
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh");
        }
        return "/api/uploads/products/" + name;
    }
}
