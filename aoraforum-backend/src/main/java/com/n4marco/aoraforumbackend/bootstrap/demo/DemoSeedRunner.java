package com.n4marco.aoraforumbackend.bootstrap.demo;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(100)
@ConditionalOnProperty(name = "app.demo-seed.enabled", havingValue = "true")
@RequiredArgsConstructor
public class DemoSeedRunner implements CommandLineRunner {
    private final DemoSeedService seed;
    @Value("${app.seed-admin.email}")
    private String adminEmail;
    @Value("${app.demo-seed.password}")
    private String password;

    @Override
    public void run(String... args) throws Exception {
        seed.seed(adminEmail, password);
    }
}
