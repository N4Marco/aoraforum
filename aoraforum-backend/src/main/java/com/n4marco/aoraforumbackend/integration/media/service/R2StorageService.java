package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import jakarta.annotation.PreDestroy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;

import java.io.InputStream;
import java.net.URI;

@Service
public class R2StorageService {

    private final ApplicationProperties.R2 config;
    private final S3Client client;

    // Kết nối R2.
    public R2StorageService(ApplicationProperties properties) {
        config = properties.r2();
        client = config.endpoint().isBlank() ? null : S3Client.builder()
                .region(Region.US_EAST_1)
                .endpointOverride(URI.create(config.endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(config.accessKey(), config.secretKey())))
                .build();
    }

    // Ghi file đã kiểm tra.
    public void upload(String key, String mime, InputStream data, long size) {
        if (client == null) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "ERR_MEDIA_STORAGE", "Chưa cấu hình R2.");
        }
        client.putObject(PutObjectRequest.builder().bucket(config.bucketName()).key(key).contentType(mime).build(),
                RequestBody.fromInputStream(data, size));
    }

    // Trả URL đọc của file.
    public String url(String key) {
        return config.publicUrl().replaceAll("/+$", "") + "/" + key;
    }

    public void delete(String key) {
        if (client == null) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "ERR_MEDIA_STORAGE", "Chưa cấu hình R2.");
        }
        client.deleteObject(DeleteObjectRequest.builder().bucket(config.bucketName()).key(key).build());
    }

    // Đóng kết nối storage.
    @PreDestroy
    public void close() {
        if (client != null) {
            client.close();
        }
    }
}
