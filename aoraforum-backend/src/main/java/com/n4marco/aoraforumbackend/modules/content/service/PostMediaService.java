package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostLimitsResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostMediaService {

    private static final PostLimitsResponse LIMITS = new PostLimitsResponse(10, 10L << 20, 1, 200L << 20);
    private static final Set<String> TYPES = Set.of("image/jpeg", "image/png", "image/webp",
            "video/mp4", "video/quicktime");

    private final MediaAssetRepository assets;
    private final R2StorageService storage;
    private final PostAccessService access;
    private final TaxonomyService taxonomy;

    // Trả giới hạn ảnh và video.
    public PostLimitsResponse limits() {
        return LIMITS;
    }

    // Kiểm file, lưu R2 rồi tạo media.
    public PostMediaResponse upload(UUID actor, UUID categoryId, MultipartFile file) throws IOException {
        access.assertPosting(actor);
        taxonomy.assertCategoryInteractive(categoryId);
        String mime = file.getContentType();
        if (mime == null || !TYPES.contains(mime)) {
            throw new BadRequestException("Định dạng media không được hỗ trợ.");
        }
        long maxBytes = mime.startsWith("video/") ? LIMITS.maxVideoBytes() : LIMITS.maxImageBytes();
        if (file.isEmpty() || file.getSize() > maxBytes) {
            throw new BadRequestException("Dung lượng media không hợp lệ.");
        }

        String key = "btl/posts/" + actor + "/" + UUID.randomUUID();
        try (var input = new BufferedInputStream(file.getInputStream())) {
            input.mark(12);
            if (!matchesMime(input.readNBytes(12), mime)) {
                throw new BadRequestException("Loại file không khớp nội dung.");
            }
            input.reset();
            storage.upload(key, mime, input, file.getSize());
        }
        return response(assets.save(MediaAsset.create(actor, key, mime, file.getSize())));
    }

    // Kiểm quyền và giới hạn media của body.
    public void validate(PostBody body, UUID author) {
        Set<UUID> used = new HashSet<>();
        int videos = 0;
        for (PostBlock block : body.blocks()) {
            UUID mediaId = block.mediaId();
            if (mediaId == null) {
                continue;
            }
            if (!used.add(mediaId) || used.size() > LIMITS.maxCount()) {
                throw new BadRequestException("Số lượng media không hợp lệ.");
            }
            MediaAsset asset = assets.findById(mediaId).filter(item -> item.getOwnerId().equals(author))
                    .orElseThrow(() -> new BadRequestException("Media không thuộc tác giả."));
            if (!block.type().equals(asset.isVideo() ? "video" : "image")) {
                throw new BadRequestException("Loại media không khớp nội dung.");
            }
            if (asset.isVideo() && ++videos > LIMITS.maxVideoCount()) {
                throw new BadRequestException("Vượt số video cho phép.");
            }
        }
    }

    // Đọc file theo thứ tự block.
    public List<PostMediaResponse> forBody(PostBody body) {
        return body.blocks().stream().map(PostBlock::mediaId).filter(Objects::nonNull)
                .map(id -> assets.findById(id).orElseThrow()).map(this::response).toList();
    }

    // Trả URL đọc từ key cố định.
    private PostMediaResponse response(MediaAsset asset) {
        return new PostMediaResponse(asset.getId(), asset.isVideo() ? "VIDEO" : "IMAGE",
                storage.url(asset.getObjectKey()), asset.getMimeType(), asset.getSizeBytes());
    }

    // Đối chiếu chữ ký đầu file.
    private boolean matchesMime(byte[] bytes, String mime) {
        if (bytes.length < 12) {
            return false;
        }
        String header = new String(bytes, StandardCharsets.ISO_8859_1);
        return switch (mime) {
            case "image/jpeg" -> (bytes[0] & 0xff) == 0xff && (bytes[1] & 0xff) == 0xd8 && (bytes[2] & 0xff) == 0xff;
            case "image/png" -> (bytes[0] & 0xff) == 0x89 && header.startsWith("PNG\r\n\u001a\n", 1);
            case "image/webp" -> header.startsWith("RIFF") && header.startsWith("WEBP", 8);
            case "video/mp4" -> header.startsWith("ftyp", 4) && !header.startsWith("qt  ", 8);
            case "video/quicktime" -> header.startsWith("ftypqt  ", 4);
            default -> false;
        };
    }
}
