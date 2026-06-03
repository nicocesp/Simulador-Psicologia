package com.psychosim.domain.user;

import com.psychosim.shared.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserService.UserSummary>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(userService.list()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserService.UserSummary>> create(
            @Valid @RequestBody UserService.CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Usuario creado exitosamente", userService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserService.UserSummary>> update(
            @PathVariable Long id,
            @Valid @RequestBody UserService.UpdateUserRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Usuario actualizado", userService.update(id, request)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserService.UserSummary>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserService.UpdateUserStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Estado de usuario actualizado", userService.updateStatus(id, request)));
    }
}
