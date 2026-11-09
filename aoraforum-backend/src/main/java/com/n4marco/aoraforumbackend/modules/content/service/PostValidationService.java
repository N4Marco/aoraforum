package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostValidationService {

    private static final Set<String> BLOCK_TYPES = Set.of(
            "text", "heading", "quote", "bullet", "link", "image", "video");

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

            if (block.id() == null || block.id().length() > 64 || !blockIds.add(block.id())) {
                throw invalid("Định danh đoạn nội dung không hợp lệ.");
            }

            String text = block.text() == null ? "" : block.text();
            length += text.length();
            boolean attachment = block.type().equals("image") || block.type().equals("video");
            if (attachment != (block.mediaId() != null)) {
                throw invalid("Thiếu hoặc sai media trong nội dung.");
            }

            if (block.type().equals("link")) {
                try {
                    URI uri = URI.create(block.url());
                    if (!Set.of("http", "https").contains(uri.getScheme()) || uri.getHost() == null) {
                        throw invalid("Liên kết phải dùng HTTP hoặc HTTPS.");
                    }
                } catch (IllegalArgumentException | NullPointerException exception) {
                    throw invalid("Liên kết không hợp lệ.");
                }
            }

            content |= attachment || !text.isBlank() || (block.type().equals("link") && block.url() != null);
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

    private AuthException invalid(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_VALIDATION", message);
    }
}
