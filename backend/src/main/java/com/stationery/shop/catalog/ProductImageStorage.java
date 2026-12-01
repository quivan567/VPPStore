package com.stationery.shop.catalog;

import com.stationery.shop.config.ApiException;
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

@Service
public class ProductImageStorage {

    private static final Map<String, String> TYPES = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "image/gif", "gif");

    private final Path dir;

    public ProductImageStorage(@Value("${app.upload.dir:./data/uploads}") String uploadDir) {
        this.dir = Path.of(uploadDir, "products").toAbsolutePath().normalize();
    }

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Vui lòng chọn một file ảnh");
        }
        if (file.getSize() > 2 * 1024 * 1024) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Ảnh tối đa 2MB");
        }
        String ext = TYPES.get(file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT));
        if (ext == null) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "file", "Chỉ nhận JPG, PNG, WEBP hoặc GIF");
        }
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
