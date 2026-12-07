package com.n4marco.aoraforumbackend.modules.auth.seed;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.modules.auth.entity.Role;
import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.auth.service.AccountProvisioningService;
import com.n4marco.aoraforumbackend.modules.auth.service.PasswordPolicy;
import com.n4marco.aoraforumbackend.modules.auth.service.UsernamePolicy;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Component
@Order(0)
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final ApplicationProperties applicationProperties;
    private final EntityManager entityManager;
    private final UserRepository users;
    private final RoleAssignmentRepository assignments;
    private final AccountProvisioningService accounts;
    private final EmailPolicy emails;
    private final UsernamePolicy usernames;
    private final PasswordPolicy passwords;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String @NonNull ... args) {
        ApplicationProperties.SeedAdmin seedAdmin = applicationProperties.seedAdmin();
        String email = seedAdmin.email();
        String username = seedAdmin.username();
        String password = seedAdmin.password();

        email = emails.normalizeAndValidate(email);
        if (users.existsByEmailIgnoreCase(email)) {
            log.info("Bỏ qua seed Admin: email đã tồn tại.");
            return;
        }

        username = usernames.normalizeAndValidate(username);
        passwords.validate(password);

        Role adminRole = entityManager.createQuery(
                        "SELECT r FROM Role r WHERE r.code = :code", Role.class
                )
                .setParameter("code", "ADMIN")
                .getResultStream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy role ADMIN trong database."));

        Instant now = Instant.now();
        User user = accounts.createPasswordAccount(email, username, passwordEncoder.encode(password), now);
        assignments.save(RoleAssignment.createGlobal(user, adminRole, user, now));
        log.info("Đã seed tài khoản Admin.");
    }
}
