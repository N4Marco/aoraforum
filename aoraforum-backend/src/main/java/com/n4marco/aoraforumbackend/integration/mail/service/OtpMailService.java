package com.n4marco.aoraforumbackend.integration.mail.service;

import com.n4marco.aoraforumbackend.integration.mail.enums.OtpMailPurpose;
import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OtpMailService {

    private final EmailSender emailSender;

    // Soạn và gửi mã OTP.
    public void sendOtp(
            String recipient,
            String otp,
            OtpMailPurpose purpose,
            long validMinutes
    ) {
        String text = "Mã " + purpose.description() + " của bạn là: " + otp + "\n\n"
                + "Mã có hiệu lực trong " + validMinutes + " phút. "
                + "Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.";
        String html = "<p>Mã " + purpose.description() + " của bạn là:</p>"
                + "<p style=\"font-size:28px;font-weight:700;letter-spacing:6px\">" + otp + "</p>"
                + "<p>Mã có hiệu lực trong " + validMinutes + " phút. "
                + "Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.</p>";

        emailSender.send(new EmailMessage(
                List.of(recipient),
                purpose.subject(),
                text,
                html
        ));
    }
}
