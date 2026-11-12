package com.n4marco.aoraforumbackend.integration.firebase.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class FcmTokenCipher {

    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public FcmTokenCipher(ApplicationProperties properties) {
        byte[] bytes = Base64.getDecoder().decode(properties.fcm().tokenEncryptionKey());
        if (bytes.length != 32) {
            throw new IllegalStateException("FCM_TOKEN_ENCRYPTION_KEY phải là khóa Base64 của 32 byte.");
        }
        key = new SecretKeySpec(bytes, "AES");
    }

    public String encrypt(String value) {
        try {
            byte[] iv = new byte[12];
            random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));
            byte[] encrypted = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + encrypted.length).put(iv).put(encrypted).array());
        } catch (GeneralSecurityException failure) {
            throw new IllegalStateException("Không thể mã hóa token FCM.", failure);
        }
    }

    public String decrypt(String value) {
        try {
            ByteBuffer buffer = ByteBuffer.wrap(Base64.getDecoder().decode(value));
            byte[] iv = new byte[12];
            buffer.get(iv);
            byte[] encrypted = new byte[buffer.remaining()];
            buffer.get(encrypted);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            return new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException failure) {
            throw new IllegalStateException("Không thể giải mã token FCM.", failure);
        }
    }
}
