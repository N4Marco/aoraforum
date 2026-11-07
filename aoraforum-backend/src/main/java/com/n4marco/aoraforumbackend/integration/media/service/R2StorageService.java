package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.media.model.ImageContent;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CopyObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;

@Service
public class R2StorageService {

    private final ApplicationProperties appProperties;
    private final S3Client s3Client;

    public R2StorageService(ApplicationProperties appProperties) {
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

    public void deleteObject(String key) {
        ApplicationProperties.R2 r2Config = appProperties.r2();
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(r2Config.bucketName())
                .key(key)
                .build());
    }

    /** Cấp URL upload trực tiếp có thời hạn; client không được tự chọn bucket hoặc object key. */
    public String presignUpload(String key, String mime) {
        ApplicationProperties.R2 config = appProperties.r2();
        try (S3Presigner presigner = S3Presigner.builder()
                .region(Region.US_EAST_1).endpointOverride(URI.create(config.endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(config.accessKey(), config.secretKey())))
                .build()) {
            return presigner.presignPutObject(PutObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(10))
                    .putObjectRequest(PutObjectRequest.builder().bucket(config.bucketName())
                            .key(key).contentType(mime).build()).build()).url().toString();
        }
    }

    /** Đọc tối đa giới hạn cho phép khi finalize, không tải object quá lớn vào bộ nhớ. */
    public ImageContent readImage(String key, String mime, int maximumBytes) throws IOException {
        try (var response = s3Client.getObject(GetObjectRequest.builder()
                .bucket(appProperties.r2().bucketName()).key(key).build())) {
            return new ImageContent(response.readNBytes(maximumBytes + 1), mime, response.response().eTag(), maximumBytes);
        }
    }

    /** Chuyển ảnh đã kiểm tra sang key không thể ghi đè bằng URL upload tạm. */
    public void copyObject(String sourceKey, String destinationKey, String expectedETag) {
        String bucket = appProperties.r2().bucketName();
        s3Client.copyObject(CopyObjectRequest.builder().bucket(bucket).key(destinationKey)
                .copySource(bucket + "/" + sourceKey).copySourceIfMatch(expectedETag).build());
    }

}
