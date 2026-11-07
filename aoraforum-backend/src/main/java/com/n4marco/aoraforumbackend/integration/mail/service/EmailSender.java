package com.n4marco.aoraforumbackend.integration.mail.service;

import com.n4marco.aoraforumbackend.integration.mail.dto.EmailMessage;

public interface EmailSender {

    void send(EmailMessage message);
}
