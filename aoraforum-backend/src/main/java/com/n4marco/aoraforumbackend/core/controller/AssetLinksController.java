package com.n4marco.aoraforumbackend.core.controller;

import com.n4marco.aoraforumbackend.core.dto.AssetLinksResponse;
import com.n4marco.aoraforumbackend.modules.auth.service.passkey.PasskeyService;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class AssetLinksController {

    private final PasskeyService passkeys;

    @Operation(summary = "Lấy thông tin liên kết ứng dụng Android với tên miền")
    @GetMapping("/.well-known/assetlinks.json")
    public List<AssetLinksResponse> assetLinks() {
        return passkeys.assetLinks();
    }
}
