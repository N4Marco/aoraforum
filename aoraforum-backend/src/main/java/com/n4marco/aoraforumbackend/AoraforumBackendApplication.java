package com.n4marco.aoraforumbackend;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(ApplicationProperties.class)
public class AoraforumBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(AoraforumBackendApplication.class, args);
    }

}
