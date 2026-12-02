package com.stationery.shop.auth;

import com.stationery.shop.config.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Objects;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AvatarImageTest {

    @Test
    void resizesPngAndReturnsJpeg() throws IOException {
        byte[] thumbnail = AvatarImage.prepare(upload("png", 800, 400));
        assertEquals(0xff, Byte.toUnsignedInt(thumbnail[0]));
        assertEquals(0xd8, Byte.toUnsignedInt(thumbnail[1]));
        var decoded = Objects.requireNonNull(ImageIO.read(new ByteArrayInputStream(thumbnail)));
        assertEquals(384, decoded.getWidth());
        assertEquals(192, decoded.getHeight());
    }

    @Test
    void rejectsUnsupportedFileEvenWithAnImageContentType() throws IOException {
        assertThrows(ApiException.class, () -> AvatarImage.prepare(upload("gif", 16, 16)));
    }

    @Test
    void rejectsOversizeBeforeDecoding() throws IOException {
        assertThrows(ApiException.class, () -> AvatarImage.prepare(upload("png", 4097, 8)));
        var largeFile = new MockMultipartFile("file", new byte[1024 * 1024 + 1]);
        assertThrows(ApiException.class, () -> AvatarImage.prepare(largeFile));
    }

    private MockMultipartFile upload(String format, int width, int height) throws IOException {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, output);
        return new MockMultipartFile("file", "avatar.png", "image/png", output.toByteArray());
    }
}
