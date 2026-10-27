package com.n4marco.aoraforumbackend.integration;

import java.io.InputStream;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;

import jakarta.annotation.PreDestroy;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Response;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Object;
import software.amazon.awssdk.services.s3.paginators.ListObjectsV2Iterable;

@Service
public class CloudflareR2Service {

    private final ApplicationProperties appProperties;
    private final S3Client s3Client;

    public CloudflareR2Service(ApplicationProperties appProperties) {
        this.appProperties = appProperties;
        ApplicationProperties.R2 r2Config = appProperties.r2();
        this.s3Client = S3Client.builder()
                .region(Region.US_EAST_1)
                .endpointOverride(URI.create(r2Config.endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(r2Config.accessKey(), r2Config.secretKey())
                ))
                .build();
    }

    @PreDestroy
    public void close() {
        s3Client.close();
    }

    public record MediaObject(String key, String url, long size, Instant lastModified) {}

    /**
     * Upload file lên R2 và trả về public URL.
     *
     * @param key         đường dẫn/tên file trong bucket (ví dụ: {@code "icons/elements/aero.webp"})
     * @param contentType kiểu MIME của file
     */
    public String uploadObject(String key, String contentType, InputStream data, long contentLength) {
        ApplicationProperties.R2 r2Config = appProperties.r2();
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(r2Config.bucketName())
                .key(key)
                .contentType(contentType)
                .build();

        s3Client.putObject(request, RequestBody.fromInputStream(data, contentLength));
        return r2Config.publicUrl() + "/" + key;
    }

    /** Liệt kê object theo prefix (folder), cap tối đa {@code maxKeys} object. */
    public List<MediaObject> listObjects(String prefix, int maxKeys) {
        ApplicationProperties.R2 r2Config = appProperties.r2();
        ListObjectsV2Request request = ListObjectsV2Request.builder()
                .bucket(r2Config.bucketName())
                .prefix(prefix == null ? "" : prefix)
                .build();

        List<MediaObject> result = new ArrayList<>();
        ListObjectsV2Iterable pages = s3Client.listObjectsV2Paginator(request);
        for (ListObjectsV2Response page : pages) {
            for (S3Object obj : page.contents()) {
                if (obj.key().endsWith("/")) continue;
                result.add(new MediaObject(
                        obj.key(),
                        r2Config.publicUrl() + "/" + obj.key(),
                        obj.size(),
                        obj.lastModified()
                ));
                if (result.size() >= maxKeys) return result;
            }
        }
        return result;
    }

    public void deleteObject(String key) {
        ApplicationProperties.R2 r2Config = appProperties.r2();
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(r2Config.bucketName())
                .key(key)
                .build());
    }
}
