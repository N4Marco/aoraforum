package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.integration.media.model.ImageContent;
import com.n4marco.aoraforumbackend.integration.media.validation.ValidImage;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;

import java.io.IOException;

@Service
@Validated
@RequiredArgsConstructor
public class ValidatedImageReader {
    private final R2StorageService storage;

    @ValidImage
    public ImageContent read(String key, String mime, int maximumBytes) throws IOException {
        return storage.readImage(key, mime, maximumBytes);
    }
}
