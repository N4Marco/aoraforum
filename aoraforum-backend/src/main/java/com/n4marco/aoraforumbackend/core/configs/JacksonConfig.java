package com.n4marco.aoraforumbackend.core.configs;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tools.jackson.core.JacksonException;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.module.SimpleModule;

@Configuration
public class JacksonConfig {

    @Bean
    public JsonMapperBuilderCustomizer jsonMapperBuilderCustomizer() {
        // Trim string value (EX: "   abc  " -> "abc")
        SimpleModule stringTrimmingModule = new SimpleModule()
                .addDeserializer(String.class, new ValueDeserializer<>() {
                    @Override
                    public String deserialize(JsonParser parser, DeserializationContext context) throws JacksonException {
                        String value = parser.getValueAsString();
                        return (value == null || value.trim().isEmpty()) ? null : value.trim();
                    }
                });

        return builder -> builder
                .disable(SerializationFeature.FAIL_ON_EMPTY_BEANS)
                .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .addModule(stringTrimmingModule);
    }
}
