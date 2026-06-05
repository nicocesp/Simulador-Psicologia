package com.psychosim.domain.grupo;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.psychosim.domain.user.User;
import com.psychosim.domain.user.UserRepository;
import com.psychosim.domain.user.UserRole;
import com.psychosim.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class GrupoEstudianteIntegrationTest {

    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private GrupoRepository grupoRepository;

    @Test
    void agregarEstudianteValidoIncrementaTotal() throws Exception {
        User prof = user("grupo-add-prof@test.local", UserRole.PROFESOR, true);
        User student = user("grupo-add-student@test.local", UserRole.ESTUDIANTE, true);
        Grupo grupo = emptyGroup("Grupo add ok", "G-ADD-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(prof)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", student.getEmail()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalEstudiantes").value(1))
                .andExpect(jsonPath("$.message").value("Estudiante agregado"));
    }

    @Test
    void agregarEstudianteCorreoInexistenteRetorna404() throws Exception {
        User prof = user("grupo-404-prof@test.local", UserRole.PROFESOR, true);
        Grupo grupo = emptyGroup("Grupo 404", "G-404-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(prof)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "missing-" + UUID.randomUUID() + "@test.local"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No existe un usuario con ese correo."));
    }

    @Test
    void agregarProfesorComoEstudianteRetorna400() throws Exception {
        User prof = user("grupo-role-prof@test.local", UserRole.PROFESOR, true);
        User otherProf = user("grupo-role-other@test.local", UserRole.PROFESOR, true);
        Grupo grupo = emptyGroup("Grupo rol", "G-ROL-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(prof)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", otherProf.getEmail()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El usuario existe, pero no tiene rol estudiante."));
    }

    @Test
    void agregarEstudianteInactivoRetorna400() throws Exception {
        User prof = user("grupo-inactive-prof@test.local", UserRole.PROFESOR, true);
        User inactiveStudent = user("grupo-inactive-student@test.local", UserRole.ESTUDIANTE, false);
        Grupo grupo = emptyGroup("Grupo inactivo", "G-INA-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(prof)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", inactiveStudent.getEmail()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El usuario está inactivo."));
    }

    @Test
    void agregarEstudianteDuplicadoRetorna409() throws Exception {
        User prof = user("grupo-dup-prof@test.local", UserRole.PROFESOR, true);
        User student = user("grupo-dup-student@test.local", UserRole.ESTUDIANTE, true);
        Grupo grupo = groupWithStudent("Grupo dup", "G-DUP-" + UUID.randomUUID(), prof, student);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(prof)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", student.getEmail()))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("El estudiante ya pertenece a este grupo."));
    }

    @Test
    void profesorSinPermisoSobreGrupoAjenoRetorna403() throws Exception {
        User owner = user("grupo-owner@test.local", UserRole.PROFESOR, true);
        User intruder = user("grupo-intruder@test.local", UserRole.PROFESOR, true);
        User student = user("grupo-perm-student@test.local", UserRole.ESTUDIANTE, true);
        Grupo grupo = emptyGroup("Grupo ajeno", "G-PERM-" + UUID.randomUUID(), owner);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(intruder)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", student.getEmail()))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("No tiene permisos para realizar esta acción"));
    }

    @Test
    void adminPuedeAgregarEstudianteAGrupoAjeno() throws Exception {
        User admin = user("grupo-admin@test.local", UserRole.ADMIN, true);
        User prof = user("grupo-admin-prof@test.local", UserRole.PROFESOR, true);
        User student = user("grupo-admin-student@test.local", UserRole.ESTUDIANTE, true);
        Grupo grupo = emptyGroup("Grupo admin", "G-ADM-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", student.getEmail()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalEstudiantes").value(1));
    }

    @Test
    void estudianteNoPuedeAgregarCompaneros() throws Exception {
        User prof = user("grupo-stu-prof@test.local", UserRole.PROFESOR, true);
        User student = user("grupo-stu-a@test.local", UserRole.ESTUDIANTE, true);
        User peer = user("grupo-stu-b@test.local", UserRole.ESTUDIANTE, true);
        Grupo grupo = emptyGroup("Grupo student denied", "G-STU-" + UUID.randomUUID(), prof);

        mockMvc.perform(post("/api/grupos/{id}/estudiantes", grupo.getId())
                        .header("Authorization", bearer(token(student)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", peer.getEmail()))))
                .andExpect(status().isForbidden());
    }

    private User user(String email, UserRole role, boolean active) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setNombre(role.name());
        user.setApellido("Test");
        user.setRole(role);
        user.setActivo(active);
        return userRepository.saveAndFlush(user);
    }

    private Grupo emptyGroup(String nombre, String codigo, User profesor) {
        Grupo grupo = new Grupo();
        grupo.setNombre(nombre);
        grupo.setCodigo(codigo.substring(0, Math.min(codigo.length(), 30)));
        grupo.setProfesor(profesor);
        return grupoRepository.saveAndFlush(grupo);
    }

    private Grupo groupWithStudent(String nombre, String codigo, User profesor, User estudiante) {
        Grupo grupo = emptyGroup(nombre, codigo, profesor);
        grupo.getEstudiantes().add(estudiante);
        return grupoRepository.saveAndFlush(grupo);
    }

    private String token(User user) {
        return jwtService.generateToken(user);
    }

    private String bearer(String jwt) {
        return "Bearer " + jwt;
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
