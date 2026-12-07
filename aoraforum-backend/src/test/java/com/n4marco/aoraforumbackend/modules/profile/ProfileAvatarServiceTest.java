package com.n4marco.aoraforumbackend.modules.profile;

import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileAvatarService;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

class ProfileAvatarServiceTest {
    private final ProfileService profiles = mock(ProfileService.class);
    private final R2StorageService storage = mock(R2StorageService.class);
    private final ProfileAvatarService service = new ProfileAvatarService(profiles, storage);

    @Test
    void rejectsFalseImageAndOversizedImageBeforeStorageWrites() throws Exception {
        UUID id = UUID.randomUUID();
        assertThatThrownBy(() -> service.upload(id,
                new MockMultipartFile("file", "fake.png", "image/png", "not an image".getBytes())))
                .isInstanceOf(AuthException.class);
        assertThatThrownBy(() -> service.upload(id,
                new MockMultipartFile("file", "large.png", "image/png", new byte[5 * 1024 * 1024 + 1])))
                .isInstanceOf(AuthException.class);
        assertThatThrownBy(() -> service.upload(id, image(4097, 1))).isInstanceOf(AuthException.class);
        verifyNoInteractions(storage);
    }

    @Test
    void uploadsNormalizedImageInsteadOfOriginalBytes() throws Exception {
        UUID id = UUID.randomUUID();
        AtomicReference<BufferedImage> uploaded = new AtomicReference<>();
        doAnswer(call -> {
            uploaded.set(ImageIO.read((InputStream) call.getArgument(2)));
            return null;
        }).when(storage).upload(anyString(), eq("image/png"), any(InputStream.class), anyLong());
        service.upload(id, image(2048, 512));
        assertThat(uploaded.get().getWidth()).isEqualTo(1024);
        assertThat(uploaded.get().getHeight()).isEqualTo(256);
        verify(profiles).replaceAvatar(eq(id), anyString(), eq("image/png"), anyLong());
    }

    @Test
    void removesNewObjectIfDatabaseCommitFails() throws Exception {
        UUID id = UUID.randomUUID();
        var conflict = new IllegalStateException("commit failed");
        doThrow(conflict).when(profiles).replaceAvatar(eq(id), anyString(), eq("image/png"), anyLong());
        assertThatThrownBy(() -> service.upload(id, image(50, 50))).isSameAs(conflict);
        verify(storage).delete(anyString());
    }

    private MockMultipartFile image(int width, int height) throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", output);
        return new MockMultipartFile("file", "avatar.png", "image/png", output.toByteArray());
    }
}
