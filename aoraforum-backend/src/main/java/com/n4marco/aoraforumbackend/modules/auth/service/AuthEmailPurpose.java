package com.n4marco.aoraforumbackend.modules.auth.service;

public enum AuthEmailPurpose {
    VERIFY_EMAIL("Xác minh tài khoản Aora Forum", "xác minh tài khoản"),
    RESET_PASSWORD("Đặt lại mật khẩu Aora Forum", "đặt lại mật khẩu");

    private final String subject;
    private final String description;

    AuthEmailPurpose(String subject, String description) {
        this.subject = subject;
        this.description = description;
    }

    public String subject() {
        return subject;
    }

    public String description() {
        return description;
    }
}
