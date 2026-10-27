package com.n4marco.aoraforumbackend.core.configs;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class AssetLinksController {

    private final ApplicationProperties applicationProperties;

    @GetMapping("/.well-known/assetlinks.json")
    public List<Map<String, Object>> assetLinks() {
        ApplicationProperties.Passkey passkey = applicationProperties.passkey();
        if (!passkey.enabled() || passkey.androidSha256CertFingerprints().isEmpty()) {
            return List.of();
        }

        return List.of(Map.of(
                "relation", List.of(
                        "delegate_permission/common.handle_all_urls",
                        "delegate_permission/common.get_login_creds"
                ),
                "target", Map.of(
                        "namespace", "android_app",
                        "package_name", passkey.androidPackageName(),
                        "sha256_cert_fingerprints", passkey.androidSha256CertFingerprints()
                )
        ));
    }
}
