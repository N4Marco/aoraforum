package com.n4marco.aoraforumbackend.modules.profile.service;

import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProfileAvatarService {
    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final Set<String> TYPES = Set.of("image/jpeg", "image/png");

    private final ProfileService profiles;
    private final R2StorageService storage;

    // Kiểm tra ảnh trước khi ghi storage; không giữ khóa DB lúc upload.
    public ProfileResponse upload(UUID userId, MultipartFile file) throws IOException {
        profiles.get(userId);
        String mime = file.getContentType();
        if (mime == null || !TYPES.contains(mime) || file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw invalidImage();
        }
        byte[] bytes = normalize(file, mime);
        String key = "btl/avatars/" + userId + "/" + UUID.randomUUID();
        storage.upload(key, mime, new ByteArrayInputStream(bytes), bytes.length);
        try {
            return profiles.replaceAvatar(userId, key, mime, bytes.length);
        } catch (RuntimeException failure) {
            // Giao dịch DB không bao trùm file vừa upload.
            try {
                storage.delete(key);
            } catch (RuntimeException cleanupFailure) {
                log.warn("Chưa dọn được file avatar sau khi lưu hồ sơ thất bại.");
            }
            throw failure;
        }
    }

    private byte[] normalize(MultipartFile file, String mime) throws IOException {
        byte[] bytes;
        try (var input = file.getInputStream()) {
            bytes = input.readNBytes(MAX_BYTES + 1);
        }
        if (bytes.length == 0 || bytes.length > MAX_BYTES) throw invalidImage();
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalidImage();
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName();
                if (!(mime.equals("image/png") ? format.equalsIgnoreCase("png") : format.equalsIgnoreCase("jpeg"))) {
                    throw invalidImage();
                }
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > 4096 || height > 4096) throw invalidImage();
                BufferedImage image = reader.read(0);
                double scale = Math.min(1.0, 1024.0 / Math.max(width, height));
                BufferedImage normalized = new BufferedImage(Math.max(1, (int) (width * scale)),
                        Math.max(1, (int) (height * scale)), mime.equals("image/png")
                        ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
                var graphics = normalized.createGraphics();
                try {
                    graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    graphics.drawImage(image, 0, 0, normalized.getWidth(), normalized.getHeight(), null);
                } finally {
                    graphics.dispose();
                }
                var output = new ByteArrayOutputStream();
                ImageIO.write(normalized, mime.equals("image/png") ? "png" : "jpeg", output);
                if (output.size() > MAX_BYTES) throw invalidImage();
                return output.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException failure) {
            throw invalidImage();
        }
    }

    private AuthException invalidImage() {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_PROFILE_INVALID_AVATAR",
                "Ảnh đại diện cần là JPEG hoặc PNG, không quá 5 MB và kích thước tối đa 4096 × 4096.");
    }
}
