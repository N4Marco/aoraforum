package com.n4marco.aoraforumbackend.integration.mail.service;

import com.n4marco.aoraforumbackend.integration.mail.model.EmailMessage;

public interface EmailSender {

    void send(EmailMessage message);
}
