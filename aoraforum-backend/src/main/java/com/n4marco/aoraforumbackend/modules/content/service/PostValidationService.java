package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostTextSpan;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.utils.PostUrls;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostValidationService {

    private static final Set<String> BLOCK_TYPES = Set.of(
            "text", "heading", "quote", "bullet", "ordered", "link", "image", "video", "divider", "youtube");

    private final TaxonomyService taxonomy;
    private final TagRepository tags;

    public Set<TagEntity> tags(UUID categoryId, List<UUID> ids) {
        taxonomy.assertCategoryInteractive(categoryId);
        if (new HashSet<>(ids).size() != ids.size()) {
            throw invalid("Không chọn trùng thẻ.");
        }

        Set<TagEntity> result = new HashSet<>();
        for (UUID id : ids) {
            taxonomy.assertTagInteractive(id);
            result.add(tags.findById(id).orElseThrow());
        }

        return result;
    }

    public void validate(PostWriteRequest request, boolean submit) {
        if (request.body().blocks().size() > 200) {
            throw invalid("Nội dung quá dài.");
        }

        int length = 0;
        boolean content = false;
        Set<String> blockIds = new HashSet<>();
        for (PostBlock block : request.body().blocks()) {
            if (block == null || block.type() == null || !BLOCK_TYPES.contains(block.type())) {
                throw invalid("Định dạng nội dung không hợp lệ.");
            }

            if (block.id() == null || block.id().isBlank() || block.id().length() > 64 || !blockIds.add(block.id())) {
                throw invalid("Định danh đoạn nội dung không hợp lệ.");
            }

            if (block.text() == null) {
                throw invalid("Thiếu nội dung đoạn văn.");
            }

            validateLayout(block);
            validateSpans(block);

            String text = block.text();
            length += text.length();
            boolean attachment = block.type().equals("image") || block.type().equals("video");
            if (attachment != (block.mediaId() != null)) {
                throw invalid("Thiếu hoặc sai media trong nội dung.");
            }

            if (block.url() != null && !PostUrls.isHttp(block.url())) {
                throw invalid("Liên kết phải dùng HTTP hoặc HTTPS.");
            }

            if (block.type().equals("link") && block.url() == null) {
                throw invalid("Nhập địa chỉ liên kết.");
            }

            boolean youtube = block.type().equals("youtube");
            if (youtube && PostUrls.youtubeId(block.url()) == null) {
                throw invalid("Liên kết YouTube không hợp lệ.");
            }

            content |= attachment || youtube || (!block.type().equals("divider") && !text.isBlank())
                    || (block.type().equals("link") && block.url() != null);
        }

        if (length > 100000) {
            throw invalid("Nội dung vượt quá 100.000 ký tự.");
        }

        if (!content && request.title().isBlank()) {
            throw invalid("Chưa có nội dung để lưu nháp.");
        }

        if (submit && (!content || request.title().isBlank())) {
            throw invalid("Nhập tiêu đề và nội dung trước khi gửi bài.");
        }
    }

    private void validateLayout(PostBlock block) {
        if (block.align() != null && !Set.of("left", "center", "right").contains(block.align())) {
            throw invalid("Căn lề nội dung không hợp lệ.");
        }

        if (block.level() != null && (block.level() < 1 || block.level() > 3)) {
            throw invalid("Cấp tiêu đề không hợp lệ.");
        }

        if (block.width() != null && (block.width() < 25 || block.width() > 100)) {
            throw invalid("Độ rộng media phải từ 25 đến 100 phần trăm.");
        }
    }

    private void validateSpans(PostBlock block) {
        if (block.spans() == null) {
            return;
        }

        if (block.spans().size() > 300) {
            throw invalid("Đoạn nội dung có quá nhiều định dạng.");
        }

        StringBuilder text = new StringBuilder();
        for (PostTextSpan span : block.spans()) {
            if (span == null || span.text() == null) {
                throw invalid("Định dạng chữ không hợp lệ.");
            }

            if (span.color() != null && !span.color().matches("#[0-9a-fA-F]{6}")) {
                throw invalid("Màu chữ không hợp lệ.");
            }

            if (span.fontSize() != null && (span.fontSize() < 12 || span.fontSize() > 32)) {
                throw invalid("Cỡ chữ phải từ 12 đến 32.");
            }

            if (span.url() != null && !PostUrls.isHttp(span.url())) {
                throw invalid("Liên kết trong đoạn văn không hợp lệ.");
            }

            text.append(span.text());
            if (text.length() > 100000) {
                throw invalid("Nội dung vượt quá 100.000 ký tự.");
            }
        }

        if (!text.toString().equals(block.text())) {
            throw invalid("Định dạng chữ không khớp nội dung đoạn văn.");
        }
    }

    private AuthException invalid(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_VALIDATION", message);
    }
}
