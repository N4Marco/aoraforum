package com.n4marco.aoraforumbackend.modules.profile.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.service.PostQueryService;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.PublicProfileResponse;
import com.n4marco.aoraforumbackend.modules.profile.dto.UpdateProfileRequest;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileAvatarService;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/profiles")
@RequiredArgsConstructor
public class ProfileController {
    private final ProfileService profiles;
    private final ProfileAvatarService avatars;
    private final PostQueryService posts;

    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal AuthPrincipal actor) {
        return profiles.get(actor.userId());
    }

    @PutMapping("/me")
    public ProfileResponse update(@AuthenticationPrincipal AuthPrincipal actor,
                                  @Valid @RequestBody UpdateProfileRequest request) {
        return profiles.update(actor.userId(), request);
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadAvatar(@AuthenticationPrincipal AuthPrincipal actor,
                                        @RequestParam MultipartFile file) throws IOException {
        return avatars.upload(actor.userId(), file);
    }

    @DeleteMapping("/me/avatar")
    public ProfileResponse removeAvatar(@AuthenticationPrincipal AuthPrincipal actor) {
        return profiles.removeAvatar(actor.userId());
    }

    @GetMapping("/public/{id}")
    public PublicProfileResponse publicProfile(@PathVariable UUID id) {
        return profiles.publicProfile(id);
    }

    @GetMapping("/public/{id}/posts")
    public PostPageResponse publicPosts(@PathVariable UUID id, @RequestParam(required = false) String cursor) {
        profiles.publicProfile(id);
        return posts.publishedByAuthor(id, cursor);
    }
}
