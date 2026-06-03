package com.psychosim.domain.user;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<UserSummary> list() {
        return userRepository.findAll().stream()
                .map(UserSummary::from)
                .toList();
    }

    @Transactional
    public UserSummary create(CreateUserRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("El email ya esta registrado");
        }

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setNombre(request.nombre().trim());
        user.setApellido(request.apellido().trim());
        user.setRole(request.role());
        user.setActivo(request.activo() == null || request.activo());
        return UserSummary.from(userRepository.save(user));
    }

    @Transactional
    public UserSummary update(Long id, UpdateUserRequest request) {
        User user = requireUser(id);
        String email = normalizeEmail(request.email());
        userRepository.findByEmail(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("El email ya esta registrado");
                });

        user.setEmail(email);
        user.setNombre(request.nombre().trim());
        user.setApellido(request.apellido().trim());
        user.setRole(request.role());
        if (request.password() != null && !request.password().isBlank()) {
            if (request.password().length() < 8) {
                throw new IllegalArgumentException("La contrasena debe tener al menos 8 caracteres");
            }
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        return UserSummary.from(userRepository.save(user));
    }

    @Transactional
    public UserSummary updateStatus(Long id, UpdateUserStatusRequest request) {
        User user = requireUser(id);
        user.setActivo(request.activo());
        return UserSummary.from(userRepository.save(user));
    }

    private User requireUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Usuario no encontrado: " + id));
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    public record CreateUserRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8) String password,
            @NotBlank String nombre,
            @NotBlank String apellido,
            @NotNull UserRole role,
            Boolean activo
    ) {}

    public record UpdateUserRequest(
            @Email @NotBlank String email,
            String password,
            @NotBlank String nombre,
            @NotBlank String apellido,
            @NotNull UserRole role
    ) {}

    public record UpdateUserStatusRequest(boolean activo) {}

    public record UserSummary(
            Long id,
            String nombre,
            String apellido,
            String email,
            String role,
            boolean activo
    ) {
        static UserSummary from(User user) {
            return new UserSummary(
                    user.getId(),
                    user.getNombre(),
                    user.getApellido(),
                    user.getEmail(),
                    user.getRole().name(),
                    user.isActivo()
            );
        }
    }
}
