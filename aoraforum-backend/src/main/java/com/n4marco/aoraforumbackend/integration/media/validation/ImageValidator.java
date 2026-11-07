package com.n4marco.aoraforumbackend.integration.media.validation;

import com.n4marco.aoraforumbackend.integration.media.model.ImageContent;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.Arrays;

public class ImageValidator implements ConstraintValidator<ValidImage, ImageContent> {
    @Override
    public boolean isValid(ImageContent image, ConstraintValidatorContext context) {
        if (image == null || image.bytes() == null) return false;
        byte[] data = image.bytes();
        if (data.length == 0 || data.length > image.maximumBytes() || image.declaredMime() == null) return false;
        return switch (image.declaredMime()) {
            case "image/jpeg" -> data.length >= 3 && (data[0] & 255) == 255 && (data[1] & 255) == 216 && (data[2] & 255) == 255;
            case "image/png" -> data.length >= 8 && Arrays.equals(Arrays.copyOf(data, 8), new byte[]{(byte) 137, 80, 78, 71, 13, 10, 26, 10});
            case "image/webp" -> data.length >= 12 && data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                    && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P';
            default -> false;
        };
    }
}
