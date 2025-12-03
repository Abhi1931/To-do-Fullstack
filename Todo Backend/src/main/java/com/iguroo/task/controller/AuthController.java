package com.iguroo.task.controller;


import com.iguroo.task.config.JwtUtil;
import com.iguroo.task.entity.User;
import com.iguroo.task.exception.TodoApiException;
import com.iguroo.task.repo.UserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.kafka.KafkaProperties;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.iguroo.task.dto.AuthResponseDto;
import com.iguroo.task.dto.LoginDto;
import com.iguroo.task.dto.UserDto;
import com.iguroo.task.service.AuthService;

import java.util.Map;

@RestController

@CrossOrigin(origins = "http://localhost:5173")
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserRepository userRepository;


    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/register/admin/{adminId}")
    public ResponseEntity<String> registerAdmin(@RequestBody UserDto userDto, @PathVariable Long adminId) {
        String response = authService.registerAdmin(userDto, adminId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/register")
    public ResponseEntity<String> register( @RequestBody UserDto userDto) {
        String response = authService.register(userDto);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDto> login(@RequestBody LoginDto loginDto) {
        AuthResponseDto response = authService.login(loginDto);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponseDto> refresh(@RequestBody Map<String, String> req) {
        String refreshToken = req.get("refreshToken");

        if (refreshToken == null || refreshToken.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }

        try {
            // Extract username from refresh token
            String username = jwtUtil.extractUsername(refreshToken);

            if (username == null || username.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }

            // Validate the refresh token with username
            if (!jwtUtil.validateToken(refreshToken, username)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }

            // Find user in database
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new TodoApiException(HttpStatus.NOT_FOUND, "User not found"));

            // Generate new access token
            String newAccessToken = jwtUtil.generateToken(
                    user.getUsername(),
                    user.getRoles().iterator().next().getRolename()
            );

            // Return response with new access token (keep same refresh token)
            return ResponseEntity.ok(new AuthResponseDto(
                    newAccessToken,
                    refreshToken,
                    user.getId(),
                    user.getUsername(),
                    user.getRoles().iterator().next().getRolename()
            ));

        } catch (io.jsonwebtoken.ExpiredJwtException e) {
            // Refresh token has expired
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        } catch (io.jsonwebtoken.JwtException e) {
            // Invalid JWT token
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        } catch (Exception e) {
            // Any other error
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }


}