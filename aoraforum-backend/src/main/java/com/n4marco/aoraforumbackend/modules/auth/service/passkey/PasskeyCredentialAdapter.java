package com.n4marco.aoraforumbackend.modules.auth.service.passkey;

import com.n4marco.aoraforumbackend.modules.auth.entity.PasskeyCredential;
import com.n4marco.aoraforumbackend.modules.auth.repository.PasskeyCredentialRepository;
import com.yubico.webauthn.CredentialRepository;
import com.yubico.webauthn.RegisteredCredential;
import com.yubico.webauthn.data.ByteArray;
import com.yubico.webauthn.data.PublicKeyCredentialDescriptor;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.MessageDigest;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class PasskeyCredentialAdapter implements CredentialRepository {

    private final PasskeyCredentialRepository passkeyCredentialRepository;

    @Override
    public Set<PublicKeyCredentialDescriptor> getCredentialIdsForUsername(String username) {
        return passkeyCredentialRepository.findActiveByUsername(username).stream()
                .map(credential -> PublicKeyCredentialDescriptor.builder()
                        .id(new ByteArray(credential.getCredentialId()))
                        .build())
                .collect(Collectors.toSet());
    }

    @Override
    public Optional<ByteArray> getUserHandleForUsername(String username) {
        return passkeyCredentialRepository.findActiveByUsername(username).stream()
                .findFirst()
                .map(PasskeyCredential::getUserHandle)
                .map(ByteArray::new);
    }

    @Override
    public Optional<String> getUsernameForUserHandle(ByteArray userHandle) {
        return passkeyCredentialRepository.findActiveByUserHandle(userHandle.getBytes()).stream()
                .findFirst()
                .map(credential -> credential.getUser().getUsername());
    }

    @Override
    public Optional<RegisteredCredential> lookup(ByteArray credentialId, ByteArray userHandle) {
        return passkeyCredentialRepository.findActiveByCredentialId(credentialId.getBytes()).stream()
                .filter(credential -> MessageDigestSupport.equals(
                        credential.getUserHandle(),
                        userHandle.getBytes()
                ))
                .findFirst()
                .map(this::toRegisteredCredential);
    }

    @Override
    public Set<RegisteredCredential> lookupAll(ByteArray credentialId) {
        return passkeyCredentialRepository.findActiveByCredentialId(credentialId.getBytes()).stream()
                .map(this::toRegisteredCredential)
                .collect(Collectors.toSet());
    }

    @SuppressWarnings("deprecation")
    private RegisteredCredential toRegisteredCredential(PasskeyCredential credential) {
        return RegisteredCredential.builder()
                .credentialId(new ByteArray(credential.getCredentialId()))
                .userHandle(new ByteArray(credential.getUserHandle()))
                .publicKeyCose(new ByteArray(credential.getPublicKey()))
                .signatureCount(credential.getSignCount())
                .backupEligible(Boolean.TRUE.equals(credential.getBackupEligible()))
                .backupState(Boolean.TRUE.equals(credential.getBackupState()))
                .build();
    }

    private static final class MessageDigestSupport {
        private MessageDigestSupport() {}

        static boolean equals(byte[] left, byte[] right) {
            return MessageDigest.isEqual(left, right);
        }
    }
}
