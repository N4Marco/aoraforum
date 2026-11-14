package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.integration.media.model.ValidatedVideo;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaUploadIntent;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaUploadIntentRepository;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostLimitsResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.entity.RevisionMedia;
import com.n4marco.aoraforumbackend.modules.content.repository.RevisionMediaRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostMediaService {

    private final SystemConfigRepository configs;
    private final MediaAssetRepository assets;
    private final MediaUploadIntentRepository intents;
    private final RevisionMediaRepository links;
    private final MediaService media;
    private final R2StorageService storage;
    private final PostAccessService access;
    private final TaxonomyService taxonomy;

    public PostLimitsResponse limits() {
        Map<String, Object> config = configs.findById("media.post").orElseThrow().getValue();
        return new PostLimitsResponse(
                ((Number) config.get("maxCount")).intValue(),
                ((Number) config.get("maxImageBytes")).longValue(),
                ((Number) config.get("maxVideoCount")).intValue(),
                ((Number) config.get("maxVideoBytes")).longValue()
        );
    }

    @Transactional
    public MediaUploadResponse start(UUID actor, String mime, UUID categoryId, UUID requestId) {
        access.assertPosting(actor, categoryId);
        taxonomy.assertCategoryInteractive(categoryId);
        if (!allowedMime(mime)) {
            throw new BadRequestException("Định dạng media không được hỗ trợ.");
        }

        Optional<MediaUploadIntent> previous = intents.findById(requestId);
        if (previous.isPresent()) {
            MediaUploadIntent intent = previous.get();
            boolean postUpload = intent.getObjectKey().startsWith("uploads/posts/" + actor + "/")
                    || intent.getObjectKey().startsWith("posts/" + actor + "/");
            if (!intent.getOwnerId().equals(actor) || !intent.getExpectedMimeType().equals(mime) || !postUpload) {
                throw new BadRequestException("Mã tải lên đã được sử dụng cho dữ liệu khác.");
            }

            if (intent.getStatus().equals("FINALIZED")) {
                boolean active = assets.findByUploadIntentId(intent.getId())
                        .filter(asset -> asset.getStatus().equals("ACTIVE"))
                        .isPresent();
                if (!active) {
                    throw new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_MEDIA_INVALID",
                            "Media đã hết thời gian giữ tạm. Hãy lưu lại để tải lại file trên thiết bị.");
                }

                return MediaUploadResponse.from(intent.getId(), null);
            }

            if (!intent.getStatus().equals("ISSUED")) {
                throw new BadRequestException("Lượt tải lên đã hết hạn.");
            }

            intent.renew();
            return MediaUploadResponse.from(intent.getId(), storage.presignUpload(intent.getObjectKey(), mime));
        }

        PostLimitsResponse limits = limits();
        long maximumBytes = mime.startsWith("video/") ? limits.maxVideoBytes() : limits.maxImageBytes();
        MediaUploadIntent intent = intents.save(MediaUploadIntent.postMedia(requestId, actor, mime, maximumBytes));
        return MediaUploadResponse.from(intent.getId(), storage.presignUpload(intent.getObjectKey(), mime));
    }

    @Transactional
    public PostMediaResponse finalizeUpload(UUID actor, UUID intentId) throws IOException {
        Optional<MediaAsset> existing = assets.findByUploadIntentId(intentId);
        if (existing.isPresent()) {
            MediaAsset asset = existing.get();
            if (!asset.getOwnerId().equals(actor)
                    || !asset.getObjectKey().startsWith("posts/")
                    || !asset.getStatus().equals("ACTIVE")) {
                throw new BadRequestException("Media không hợp lệ.");
            }

            return response(asset);
        }

        MediaUploadIntent intent = intents.findForUpdate(intentId)
                .filter(value -> value.getOwnerId().equals(actor))
                .filter(value -> value.getObjectKey().startsWith("uploads/posts/" + actor + "/"))
                .orElseThrow(() -> new BadRequestException("Lượt tải lên không hợp lệ."));

        if (intent.getStatus().equals("FINALIZED")) {
            return response(assets.findByUploadIntentId(intentId).orElseThrow());
        }

        if (!intent.usableBy(actor, Instant.now())) {
            throw new BadRequestException("Lượt tải lên đã hết hạn.");
        }

        if (intent.getExpectedType().equals("IMAGE")) {
            MediaAsset image = media.finalizeImage(actor, intentId, "posts");
            image.releaseReference();
            return response(image);
        }

        ValidatedVideo video = storage.validateVideo(
                intent.getObjectKey(), intent.getExpectedMimeType(), intent.getMaximumBytes());
        String finalKey = intent.getObjectKey().substring("uploads/".length());
        storage.copyObject(intent.getObjectKey(), finalKey, video.eTag());
        intent.finalizeAt(Instant.now());
        MediaAsset asset = assets.save(MediaAsset.postMedia(
                actor, intentId, finalKey, intent.getExpectedMimeType(), video.size(), video.checksum()));
        return response(asset);
    }

    public List<MediaAsset> validate(PostBody body, UUID actor) {
        List<UUID> ids = body.blocks().stream()
                .filter(block -> block.mediaId() != null)
                .map(PostBlock::mediaId)
                .toList();
        PostLimitsResponse limits = limits();
        if (ids.size() > limits.maxCount() || new HashSet<>(ids).size() != ids.size()) {
            throw new BadRequestException("Số lượng media không hợp lệ.");
        }

        List<MediaAsset> result = new ArrayList<>();
        for (PostBlock block : body.blocks()) {
            if (block.mediaId() == null) {
                continue;
            }

            MediaAsset asset = assets.findById(block.mediaId())
                    .filter(value -> value.getOwnerId().equals(actor)
                            && value.getStatus().equals("ACTIVE")
                            && value.getObjectKey().startsWith("posts/"))
                    .orElseThrow(() -> new AuthException(
                            HttpStatus.BAD_REQUEST, "ERR_POST_MEDIA_INVALID",
                            "Media không còn khả dụng. Hãy lưu lại để tải lại các file còn trên thiết bị."));
            boolean video = asset.getType().equals("VIDEO");
            long maximumBytes = video ? limits.maxVideoBytes() : limits.maxImageBytes();
            if (!allowedMime(asset.getMimeType())
                    || !block.type().equals(video ? "video" : "image")
                    || asset.getSizeBytes() > maximumBytes) {
                throw new BadRequestException("Media không khớp loại hoặc vượt giới hạn.");
            }

            result.add(asset);
        }

        long videoCount = result.stream().filter(asset -> asset.getType().equals("VIDEO")).count();
        if (videoCount > limits.maxVideoCount()) {
            throw new BadRequestException("Vượt số video cho phép.");
        }

        return result;
    }

    @Transactional
    public void replace(UUID revisionId, List<MediaAsset> mediaAssets) {
        List<RevisionMedia> previous = links.findByRevisionIdOrderBySortOrderAsc(revisionId);
        for (RevisionMedia link : previous) {
            assets.findById(link.getMediaId()).orElseThrow().releaseReference();
        }

        links.deleteAll(previous);
        links.flush();

        for (int i = 0; i < mediaAssets.size(); i++) {
            MediaAsset asset = mediaAssets.get(i);
            asset.retainReference();
            links.save(new RevisionMedia(revisionId, asset.getId(), i));
        }
    }

    public List<PostMediaResponse> forRevision(UUID revisionId) {
        return links.findByRevisionIdOrderBySortOrderAsc(revisionId).stream()
                .map(link -> response(assets.findById(link.getMediaId()).orElseThrow()))
                .toList();
    }

    private PostMediaResponse response(MediaAsset asset) {
        return new PostMediaResponse(asset.getId(), asset.getType(), media.publicUrl(asset.getObjectKey()),
                asset.getMimeType(), asset.getSizeBytes());
    }

    private boolean allowedMime(String mime) {
        if (Set.of("image/jpeg", "image/png", "image/webp").contains(mime)) {
            return true;
        }

        Object configured = configs.findById("media.post").orElseThrow().getValue().get("videoMimeTypes");
        return Set.of("video/mp4", "video/quicktime").contains(mime)
                && configured instanceof List<?> allowed
                && allowed.contains(mime);
    }
}
