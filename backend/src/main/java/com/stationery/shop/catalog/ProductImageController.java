package com.stationery.shop.catalog;

import com.stationery.shop.config.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Files;
import java.nio.file.Path;

/** Phuc vu anh san pham da tai len (thu muc data/uploads, khong nam trong repo). */
@RestController
@RequestMapping("/api/uploads/products")
public class ProductImageController {

    private final Path dir;

    public ProductImageController(@Value("${app.upload.dir:./data/uploads}") String uploadDir) {
        this.dir = Path.of(uploadDir, "products").toAbsolutePath().normalize();
    }

    @GetMapping("/{name}")
    public ResponseEntity<Resource> get(@PathVariable String name) {
        if (!name.matches("[a-f0-9\\-]{36}\\.(jpg|jpeg|png|webp|gif)")) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh");
        }
        Path file = dir.resolve(name).normalize();
        if (!file.startsWith(dir) || !Files.isRegularFile(file)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh");
        }
        MediaType type = switch (name.substring(name.lastIndexOf('.') + 1)) {
            case "png" -> MediaType.IMAGE_PNG;
            case "webp" -> MediaType.parseMediaType("image/webp");
            case "gif" -> MediaType.IMAGE_GIF;
            default -> MediaType.IMAGE_JPEG;
        };
        return ResponseEntity.ok().contentType(type).body(new FileSystemResource(file));
    }
}
