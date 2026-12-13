package com.litecode.service;

import com.litecode.dto.LoginRequest;
import com.litecode.dto.RegisterRequest;
import com.litecode.entity.User;
import com.litecode.exception.InvalidCredentialsException;
import com.litecode.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String dummyPasswordHash;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.dummyPasswordHash = passwordEncoder.encode("litecode-dummy-password");
    }

    public void register(RegisterRequest request) {
        String passwordHash = passwordEncoder.encode(request.password());

        User user = new User(request.username(), request.email(), passwordHash);

        userRepository.save(user);
    }

    public String login(LoginRequest request) {
        Optional<User> user = userRepository.findByEmail(request.email());

        String hash = user.map(User::getPasswordHash).orElse(dummyPasswordHash);

        boolean passwordMatches =  passwordEncoder.matches(request.password(), hash);

        if (user.isEmpty() || !passwordMatches) {
            throw new InvalidCredentialsException();
        }

        User account = user.orElseThrow();

        Long userId = account.getId();

        return jwtService.issueToken(userId);
    }
}
