package com.n4marco.aoraforumbackend.integration.media.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Constraint(validatedBy = ImageValidator.class)
@Target({ElementType.PARAMETER, ElementType.FIELD, ElementType.METHOD, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidImage {
    String message() default "Ảnh phải là JPEG, PNG hoặc WebP và trong giới hạn dung lượng cho phép.";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
