package com.n4marco.aoraforumbackend.integration.mail.enums;

public enum OtpMailPurpose {
    DELETE_ACCOUNT("Xác nhận xóa tài khoản Aora Forum", "xác nhận yêu cầu xóa tài khoản"),
    RESTORE_ACCOUNT("Khôi phục tài khoản Aora Forum", "khôi phục tài khoản"),
    VERIFY_EMAIL("Xác minh tài khoản Aora Forum", "xác minh tài khoản"),
    RESET_PASSWORD("Đặt lại mật khẩu Aora Forum", "đặt lại mật khẩu");

    private final String subject;
    private final String description;

    OtpMailPurpose(String subject, String description) {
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
