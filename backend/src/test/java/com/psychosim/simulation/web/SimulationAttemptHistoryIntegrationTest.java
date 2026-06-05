package com.psychosim.simulation.web;

import com.psychosim.domain.grupo.Grupo;
import com.psychosim.domain.grupo.GrupoRepository;
import com.psychosim.domain.user.User;
import com.psychosim.domain.user.UserRepository;
import com.psychosim.domain.user.UserRole;
import com.psychosim.security.JwtService;
import com.psychosim.simulation.domain.model.AttemptStatus;
import com.psychosim.simulation.domain.model.CasePublicationStatus;
import com.psychosim.simulation.infrastructure.persistence.CaseVersionEntity;
import com.psychosim.simulation.infrastructure.persistence.CaseVersionJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.SceneMapEntity;
import com.psychosim.simulation.infrastructure.persistence.SceneMapJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.SimulationAttemptEntity;
import com.psychosim.simulation.infrastructure.persistence.SimulationAttemptJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.SimulationCaseEntity;
import com.psychosim.simulation.infrastructure.persistence.SimulationCaseJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.SimulationNodeEntity;
import com.psychosim.simulation.infrastructure.persistence.SimulationNodeJpaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SimulationAttemptHistoryIntegrationTest {

    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private GrupoRepository grupoRepository;
    @Autowired private SimulationCaseJpaRepository caseRepository;
    @Autowired private CaseVersionJpaRepository versionRepository;
    @Autowired private SimulationNodeJpaRepository nodeRepository;
    @Autowired private SceneMapJpaRepository sceneMapRepository;
    @Autowired private SimulationAttemptJpaRepository attemptRepository;

    @Test
    void estudianteConIntentoCompletadoRecibeHistory200() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.studentA()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].attemptId").value(fixture.completedAttempt().getId().toString()))
                .andExpect(jsonPath("$.data[0].status").value("COMPLETED"));
    }

    @Test
    void estudianteConIntentoEnProgresoRecibeHistory200() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.studentB()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].attemptId").value(fixture.inProgressAttempt().getId().toString()))
                .andExpect(jsonPath("$.data[0].status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data[0].totalDurationSeconds").isEmpty());
    }

    @Test
    void estudianteSinIntentosRecibeListaVacia200() throws Exception {
        User student = user("history-empty@test.local", UserRole.ESTUDIANTE, true);
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(student))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
    }

    @Test
    void estudianteNoVeIntentosDeOtroEstudiante() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.studentA()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].attemptId").value(fixture.completedAttempt().getId().toString()));

        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.studentB()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].attemptId").value(fixture.inProgressAttempt().getId().toString()));
    }

    @Test
    void profesorYAdminNoPuedenUsarHistoryEndpoint() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.professor()))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isForbidden());
    }

    @Test
    void datosIncompletosNoCausan500() throws Exception {
        User admin = user("history-incomplete-admin@test.local", UserRole.ADMIN, true);
        User student = user("history-incomplete@test.local", UserRole.ESTUDIANTE, true);

        SimulationCaseEntity simulationCase = new SimulationCaseEntity();
        simulationCase.setCode("INCOMPLETE-" + UUID.randomUUID());
        simulationCase.setTitle("Caso incompleto");
        simulationCase.setDescription("Caso");
        simulationCase.setCreatedBy(admin);
        simulationCase = caseRepository.saveAndFlush(simulationCase);

        CaseVersionEntity version = new CaseVersionEntity();
        version.setSimulationCase(simulationCase);
        version.setSemanticVersion("1.0.0");
        version.setStatus(CasePublicationStatus.PUBLISHED);
        version.setNarrativeContext("Contexto");
        version.setCreatedBy(admin);
        version.setPublishedAt(LocalDateTime.now());
        version = versionRepository.saveAndFlush(version);

        SimulationNodeEntity node = new SimulationNodeEntity();
        node.setCaseVersion(version);
        node.setNodeKey("inicio");
        node.setTitle("Inicio");
        node.setNarrative("Narrativa");
        node.setStartNode(true);
        node.setTerminalNode(false);
        node = nodeRepository.saveAndFlush(node);

        SimulationAttemptEntity attempt = attempt(version, node, student, AttemptStatus.SAFE_EXITED, 55);
        attempt.setEndedAt(null);
        attemptRepository.saveAndFlush(attempt);

        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(student))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].attemptId").value(attempt.getId().toString()))
                .andExpect(jsonPath("$.data[0].totalDurationSeconds").isEmpty())
                .andExpect(jsonPath("$.data[0].endedAt").isEmpty());
    }

    @Test
    void historyNoSeEnrutaComoAttemptId() throws Exception {
        User student = user("history-route@test.local", UserRole.ESTUDIANTE, true);
        mockMvc.perform(get("/api/simulation/attempts/history")
                        .header("Authorization", bearer(token(student))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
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

    private String token(User user) {
        return jwtService.generateToken(user);
    }

    private String bearer(String jwt) {
        return "Bearer " + jwt;
    }

    private Fixture fixtureWithAttempts() {
        User admin = user("history-admin@test.local", UserRole.ADMIN, true);
        User professor = user("history-prof@test.local", UserRole.PROFESOR, true);
        User studentA = user("history-student-a@test.local", UserRole.ESTUDIANTE, true);
        User studentB = user("history-student-b@test.local", UserRole.ESTUDIANTE, true);

        Grupo group = new Grupo();
        group.setNombre("Grupo history");
        group.setCodigo("HIST-" + UUID.randomUUID().toString().substring(0, 8));
        group.setProfesor(professor);
        group.getEstudiantes().add(studentA);
        group.getEstudiantes().add(studentB);
        grupoRepository.saveAndFlush(group);

        SimulationCaseEntity simulationCase = new SimulationCaseEntity();
        simulationCase.setCode("HIST-" + UUID.randomUUID());
        simulationCase.setTitle("Caso history");
        simulationCase.setDescription("Caso para pruebas de historial");
        simulationCase.setCreatedBy(admin);
        simulationCase = caseRepository.saveAndFlush(simulationCase);

        CaseVersionEntity version = new CaseVersionEntity();
        version.setSimulationCase(simulationCase);
        version.setSemanticVersion("1.0.0");
        version.setStatus(CasePublicationStatus.PUBLISHED);
        version.setNarrativeContext("Contexto");
        version.setCreatedBy(admin);
        version.setPublishedAt(LocalDateTime.now());
        version = versionRepository.saveAndFlush(version);

        SimulationNodeEntity node = new SimulationNodeEntity();
        node.setCaseVersion(version);
        node.setNodeKey("inicio");
        node.setTitle("Inicio");
        node.setNarrative("Narrativa");
        node.setStartNode(true);
        node.setTerminalNode(false);
        node = nodeRepository.saveAndFlush(node);

        SceneMapEntity sceneMap = new SceneMapEntity();
        sceneMap.setCaseVersion(version);
        sceneMap.setNode(node);
        sceneMap.setMapKey("mapa-history");
        sceneMap.setTitle("Mapa history");
        sceneMapRepository.saveAndFlush(sceneMap);

        SimulationAttemptEntity completed = attempt(version, node, studentA, AttemptStatus.COMPLETED, 90);
        SimulationAttemptEntity inProgress = attempt(version, node, studentB, AttemptStatus.IN_PROGRESS, 40);
        inProgress.setEndedAt(null);
        attemptRepository.saveAndFlush(inProgress);

        return new Fixture(admin, professor, studentA, studentB, completed, inProgress);
    }

    private SimulationAttemptEntity attempt(
            CaseVersionEntity version,
            SimulationNodeEntity node,
            User student,
            AttemptStatus status,
            int score
    ) {
        SimulationAttemptEntity attempt = new SimulationAttemptEntity();
        attempt.setId(UUID.randomUUID());
        attempt.setAttemptTokenHash(UUID.randomUUID().toString());
        attempt.setCaseVersion(version);
        attempt.setStudent(student);
        attempt.setCurrentNode(node);
        attempt.setStatus(status);
        attempt.setAccumulatedScore(score);
        attempt.setStressIndex(10);
        attempt.setVictimRisk(20);
        attempt.setUserTrust(80);
        attempt.setStartedAt(LocalDateTime.now().minusMinutes(30));
        if (status != AttemptStatus.IN_PROGRESS) {
            attempt.setEndedAt(LocalDateTime.now());
        }
        return attemptRepository.saveAndFlush(attempt);
    }

    private record Fixture(
            User admin,
            User professor,
            User studentA,
            User studentB,
            SimulationAttemptEntity completedAttempt,
            SimulationAttemptEntity inProgressAttempt
    ) {
    }
}
