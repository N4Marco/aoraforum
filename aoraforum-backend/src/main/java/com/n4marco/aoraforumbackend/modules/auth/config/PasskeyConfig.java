package com.n4marco.aoraforumbackend.modules.auth.config;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.modules.auth.service.passkey.PasskeyCredentialAdapter;
import com.yubico.webauthn.RelyingParty;
import com.yubico.webauthn.data.RelyingPartyIdentity;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Set;

@Configuration
@RequiredArgsConstructor
public class PasskeyConfig {

    private final ApplicationProperties applicationProperties;

    @Bean
    public RelyingParty relyingParty(PasskeyCredentialAdapter credentialAdapter) {
        ApplicationProperties.Passkey properties = applicationProperties.passkey();
        return RelyingParty.builder()
                .identity(RelyingPartyIdentity.builder()
                        .id(properties.rpId())
                        .name(properties.rpName())
                        .build())
                .credentialRepository(credentialAdapter)
                .origins(Set.copyOf(properties.allowedOrigins()))
                .allowOriginPort(false)
                .allowOriginSubdomain(false)
                .allowUntrustedAttestation(true)
                .validateSignatureCounter(true)
                .build();
    }
}
