package com.litecode.service;

import com.litecode.dto.AccountProfile;
import com.litecode.dto.PublicProfile;
import com.litecode.entity.User;
import com.litecode.repository.UserRepository;
import com.litecode.dto.UpdateProfileRequest;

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

    // Возвращает публичный профиль по имени пользователя
    public Optional<PublicProfile> getPublicProfile(String username) {
        return userRepository.findByUsernameIgnoreCase(username)
                .map(user -> new PublicProfile(
                        user.getUsername(),
                        user.getDisplayName(),
                        user.getBio(),
                        user.getCity(),
                        user.getGithubUsername()
                ));
    }

    public Optional<AccountProfile> updateProfile(
            Long userId,
            UpdateProfileRequest request
    ) {
        return userRepository.findById(userId)
                .map(user -> {
                    user.changeDisplayName(request.displayName());

                    user.updateProfileDetails(
                            request.bio() != null ? request.bio() : user.getBio(),
                            request.city() != null ? request.city() : user.getCity(),
                            request.githubUsername() != null
                                    ? request.githubUsername()
                                    : user.getGithubUsername()
                    );

                    User savedUser = userRepository.save(user);

                    return toProfile(savedUser);
                });
    }

    private AccountProfile toProfile(User user) {
        return new AccountProfile(
                user.getUsername(),
                user.getEmail(),
                user.getDisplayName(),
                user.getBio(),
                user.getCity(),
                user.getGithubUsername()
        );
    }
}
