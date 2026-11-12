package com.n4marco.aoraforumbackend.modules.profile.controller;

import com.n4marco.aoraforumbackend.integration.media.dto.AvatarUploadRequest;
import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.service.PostQueryService;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.PublicProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.UpdateProfileRequest;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileAvatarService;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/profiles")
@RequiredArgsConstructor
public class ProfileController {
    private final ProfileService service;
    private final ProfileAvatarService avatars;
    private final PostQueryService posts;

    @Operation(summary = "Tạo lượt tải ảnh đại diện")
    @PostMapping("/me/avatar/start")
    public MediaUploadResponse startAvatar(@AuthenticationPrincipal AuthPrincipal principal,
                                        @Valid @RequestBody AvatarUploadRequest request) {
        return avatars.start(principal.userId(), request.mime());
    }

    @Operation(summary = "Xác nhận và cập nhật ảnh đại diện")
    @PostMapping("/me/avatar/{intentId}/finalize")
    public ProfileResponse finalizeAvatar(@AuthenticationPrincipal AuthPrincipal principal,
                                          @PathVariable UUID intentId) throws IOException {
        return avatars.finalizeUpload(principal.userId(), intentId);
    }

    @Operation(summary = "Xóa ảnh đại diện của tài khoản hiện tại")
    @DeleteMapping("/me/avatar")
    public ProfileResponse removeAvatar(@AuthenticationPrincipal AuthPrincipal principal) {
        return avatars.remove(principal.userId());
    }

    @Operation(summary = "Xem hồ sơ của tài khoản hiện tại")
    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal AuthPrincipal principal) {
        return service.get(principal.userId());
    }

    @Operation(summary = "Cập nhật hồ sơ của tài khoản hiện tại")
    @PutMapping("/me")
    public ProfileResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                  @Valid @RequestBody UpdateProfileRequest request) {
        return service.update(principal.userId(), request);
    }

    @Operation(summary = "Xem hồ sơ công khai của người dùng")
    @GetMapping("/public/{id}")
    public PublicProfileResponse publicProfile(@PathVariable UUID id) {
        return service.publicProfile(id);
    }

    @GetMapping("/public/{id}/posts")
    public PostPageResponse publicPosts(@PathVariable UUID id, @RequestParam(required = false) String cursor) {
        service.publicProfile(id);
        return posts.list(id, true, null, cursor, null, null, "latest", null, true);
    }

}
