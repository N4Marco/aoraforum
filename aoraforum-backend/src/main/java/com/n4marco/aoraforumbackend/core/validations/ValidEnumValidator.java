package com.n4marco.aoraforumbackend.core.validations;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

public class ValidEnumValidator implements ConstraintValidator<ValidEnum, String> {

    private Set<String> acceptedValues;
    private boolean nullable;
    private boolean ignoreCase;

    @Override
    public void initialize(ValidEnum annotation) {
        this.nullable = annotation.nullable();
        this.ignoreCase = annotation.ignoreCase();
        Class<? extends Enum<?>> enumClass = annotation.enumClass();
        Enum<?>[] enumConstants = enumClass.getEnumConstants();
        if (enumConstants != null) {
            this.acceptedValues = Arrays.stream(enumConstants)
                    .map(e -> ignoreCase ? e.name().toUpperCase() : e.name())
                    .collect(Collectors.toUnmodifiableSet());
        } else {
            this.acceptedValues = Set.of();
        }
    }

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return nullable;
        }
        String checkValue = ignoreCase ? value.trim().toUpperCase() : value.trim();
        return acceptedValues.contains(checkValue);
    }
}
