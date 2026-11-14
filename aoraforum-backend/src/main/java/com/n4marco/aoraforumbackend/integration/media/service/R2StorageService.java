package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.integration.media.model.ValidatedVideo;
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
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;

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
                .region(Region.US_EAST_1)
                .endpointOverride(URI.create(config.endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(config.accessKey(), config.secretKey())))
                .build()) {
            PutObjectRequest objectRequest = PutObjectRequest.builder()
                    .bucket(config.bucketName())
                    .key(key)
                    .contentType(mime)
                    .build();
            PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(10))
                    .putObjectRequest(objectRequest)
                    .build();
            return presigner.presignPutObject(presignRequest).url().toString();
        }
    }

    /** Đọc tối đa giới hạn cho phép khi finalize, không tải object quá lớn vào bộ nhớ. */
    public ImageContent readImage(String key, String mime, int maximumBytes) throws IOException {
        GetObjectRequest request = GetObjectRequest.builder()
                .bucket(appProperties.r2().bucketName())
                .key(key)
                .build();
        try (var response = s3Client.getObject(request)) {
            return new ImageContent(response.readNBytes(maximumBytes + 1), mime, response.response().eTag(), maximumBytes);
        }
    }

    public ValidatedVideo validateVideo(String key, String mime, long maximumBytes) throws IOException {
        GetObjectRequest request = GetObjectRequest.builder()
                .bucket(appProperties.r2().bucketName())
                .key(key)
                .build();
        try (var response = s3Client.getObject(request)) {
            long contentLength = response.response().contentLength();
            if (contentLength <= 0 || contentLength > maximumBytes || !mime.equals(response.response().contentType())) {
                throw new BadRequestException("Video không hợp lệ.");
            }

            byte[] header = response.readNBytes(32);
            boolean ftyp = header.length >= 12 && header[4] == 'f' && header[5] == 't'
                    && header[6] == 'y' && header[7] == 'p';
            if (!ftyp) {
                throw new BadRequestException("Video phải là MP4/MOV.");
            }

            boolean quicktime = header[8] == 'q' && header[9] == 't';
            if ((mime.equals("video/quicktime") && !quicktime) || (mime.equals("video/mp4") && quicktime)) {
                throw new BadRequestException("MIME video không khớp nội dung.");
            }

            MessageDigest digest;
            try {
                digest = MessageDigest.getInstance("SHA-256");
            } catch (NoSuchAlgorithmException exception) {
                throw new IllegalStateException(exception);
            }

            digest.update(header);
            long size = header.length;
            byte[] buffer = new byte[65536];
            int read;
            while ((read = response.read(buffer)) != -1) {
                size += read;
                if (size > maximumBytes) {
                    throw new IOException("Video vượt dung lượng cho phép.");
                }

                digest.update(buffer, 0, read);
            }

            return new ValidatedVideo(
                    size, HexFormat.of().formatHex(digest.digest()), response.response().eTag());
        }
    }

    /** Chuyển ảnh đã kiểm tra sang key không thể ghi đè bằng URL upload tạm. */
    public void copyObject(String sourceKey, String destinationKey, String expectedETag) {
        String bucket = appProperties.r2().bucketName();
        s3Client.copyObject(CopyObjectRequest.builder()
                .bucket(bucket)
                .key(destinationKey)
                .copySource(bucket + "/" + sourceKey)
                .copySourceIfMatch(expectedETag)
                .build());
    }

}
