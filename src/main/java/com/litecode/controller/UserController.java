package com.litecode.controller;

import com.litecode.dto.AccountProfile;
import com.litecode.dto.UpdateProfileRequest;
import com.litecode.service.UserService;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.litecode.dto.PublicProfile;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Map;

@RestController
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/api/users/me")
    public Map<String, String> me(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("userId", jwt.getSubject());
    }

    @GetMapping("/api/users/me/profile")
    public ResponseEntity<AccountProfile> getProfile(@AuthenticationPrincipal Jwt jwt) {
        Long userId = Long.valueOf(jwt.getSubject());

        return ResponseEntity.of(userService.getProfile(userId));
    }

    @PatchMapping("/api/users/me/profile")
    public ResponseEntity<AccountProfile> updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        Long userId = Long.valueOf(jwt.getSubject());

        return ResponseEntity.of(
                userService.updateProfile(
                        userId,
                        request

                )
        );
    }

    // Возвращает публичный профиль любого пользователя
    @GetMapping("/api/profiles/{username}")
    public ResponseEntity<PublicProfile> getPublicProfile(
            @PathVariable("username") String username
    ) {
        return ResponseEntity.of(
                userService.getPublicProfile(username)
        );
    }
}
