package com.n4marco.aoraforumbackend.integration.firebase.config;

import com.google.auth.oauth2.ServiceAccountCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Configuration
public class FirebaseConfig {

    @Bean(destroyMethod = "delete")
    public FirebaseApp firebaseApp(ApplicationProperties properties) throws IOException {
        var config = properties.fcm();
        try (var input = Files.newInputStream(Path.of(config.serviceAccountFile()))) {
            var credentials = ServiceAccountCredentials.fromStream(input);
            if (!config.projectId().equals(credentials.getProjectId())) {
                throw new IllegalStateException("Firebase project của backend không khớp service account.");
            }
            var options = FirebaseOptions.builder().setCredentials(credentials).setProjectId(config.projectId())
                    .setConnectTimeout(10000).setReadTimeout(15000).setWriteTimeout(15000).build();
            return FirebaseApp.initializeApp(options, "aoraforum-fcm");
        }
    }

    @Bean
    public FirebaseMessaging firebaseMessaging(FirebaseApp app) {
        return FirebaseMessaging.getInstance(app);
    }
}
