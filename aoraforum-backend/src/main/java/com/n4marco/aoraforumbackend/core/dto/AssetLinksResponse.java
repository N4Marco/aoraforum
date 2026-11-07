package com.n4marco.aoraforumbackend.core.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record AssetLinksResponse(List<String> relation, Target target) {
    public static AssetLinksResponse from(List<String> relation, Target target) {
        return new AssetLinksResponse(relation, target);
    }

    public record Target(
            String namespace,
            @JsonProperty("package_name") String packageName,
            @JsonProperty("sha256_cert_fingerprints") List<String> sha256CertFingerprints
    ) {
        public static Target from(String namespace, String packageName, List<String> sha256CertFingerprints) {
            return new Target(namespace, packageName, sha256CertFingerprints);
        }
    }
}
