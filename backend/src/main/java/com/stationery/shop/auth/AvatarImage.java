package com.stationery.shop.auth;

import com.stationery.shop.config.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

final class AvatarImage {

    private static final long MAX_FILE_BYTES = 1024 * 1024;
    private static final int MAX_INPUT_DIMENSION = 4096;
    private static final int AVATAR_DIMENSION = 384;

    private AvatarImage() {
    }

    static byte[] prepare(MultipartFile file) {
        if (file.isEmpty()) {
            throw invalid("Vui lòng chọn ảnh đại diện");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw invalid("Ảnh đại diện phải nhỏ hơn hoặc bằng 1 MB");
        }

        try (var input = new MemoryCacheImageInputStream(file.getInputStream())) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalid("Chỉ hỗ trợ ảnh JPG hoặc PNG");
            }

            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName();
                if (!format.equalsIgnoreCase("jpeg") && !format.equalsIgnoreCase("png")) {
                    throw invalid("Chỉ hỗ trợ ảnh JPG hoặc PNG");
                }
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (Math.max(width, height) > MAX_INPUT_DIMENSION) {
                    throw invalid("Mỗi chiều của ảnh tối đa 4096 pixel");
                }
                return encode(reader.read(0), width, height);
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException e) {
            throw invalid("Không đọc được ảnh. Vui lòng chọn ảnh JPG hoặc PNG khác");
        }
    }

    private static byte[] encode(BufferedImage source, int width, int height) throws IOException {
        double scale = Math.min(1, (double) AVATAR_DIMENSION / Math.max(width, height));
        int resizedWidth = Math.max(1, (int) Math.round(width * scale));
        int resizedHeight = Math.max(1, (int) Math.round(height * scale));
        var resized = new BufferedImage(resizedWidth, resizedHeight, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = resized.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.drawImage(source, 0, 0, resizedWidth, resizedHeight, Color.WHITE, null);
        } finally {
            graphics.dispose();
        }
        var output = new ByteArrayOutputStream();
        ImageIO.write(resized, "jpeg", output);
        return output.toByteArray();
    }

    private static ApiException invalid(String message) {
        return ApiException.field(HttpStatus.BAD_REQUEST, "file", message);
    }
}
