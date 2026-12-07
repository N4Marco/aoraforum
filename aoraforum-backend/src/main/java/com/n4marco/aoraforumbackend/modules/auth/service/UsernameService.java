package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UsernameService {
    private final UserRepository users;
    private final UsernamePolicy policy;

    @Transactional
    public User change(UUID id, String value) {
        User user = users.findForUpdate(id).orElseThrow(() -> new AuthException(
                HttpStatus.NOT_FOUND, "ERR_PROFILE_NOT_FOUND", "Không tìm thấy hồ sơ này."));
        String username = policy.normalizeAndValidate(value);
        if (!username.equalsIgnoreCase(user.getUsername()) && users.existsByUsernameIgnoreCase(username)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_PROFILE_USERNAME_TAKEN",
                    "Tên người dùng đã được sử dụng. Vui lòng chọn tên khác.");
        }
        user.changeUsername(username);
        users.flush();
        return user;
    }
}
