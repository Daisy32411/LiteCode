package com.litecode.service;

import com.litecode.dto.AccountProfile;
import com.litecode.entity.User;
import com.litecode.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.Optional;

/** Читает профиль и сохраняет изменения псевдонима. */
@Service
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Optional<AccountProfile> getProfile(Long userId) {
        return userRepository.findById(userId).map(this::toProfile);
    }

    public Optional<AccountProfile> updateDisplayName(Long userId, String displayName) {
        return userRepository.findById(userId).map(user -> {
            user.changeDisplayName(displayName);
            return toProfile(userRepository.save(user));
        });
    }

    private AccountProfile toProfile(User user) {
        return new AccountProfile(user.getUsername(), user.getEmail(), user.getDisplayName());
    }
}
