package com.psychosim.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.psychosim.domain.grupo.Grupo;
import com.psychosim.domain.grupo.GrupoRepository;
import com.psychosim.domain.user.User;
import com.psychosim.domain.user.UserRepository;
import com.psychosim.domain.user.UserRole;
import com.psychosim.simulation.domain.model.AttemptStatus;
import com.psychosim.simulation.domain.model.CasePublicationStatus;
import com.psychosim.simulation.infrastructure.persistence.CaseVersionEntity;
import com.psychosim.simulation.infrastructure.persistence.CaseVersionJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.RubricCriterionEntity;
import com.psychosim.simulation.infrastructure.persistence.RubricCriterionJpaRepository;
import com.psychosim.simulation.infrastructure.persistence.RubricEntity;
import com.psychosim.simulation.infrastructure.persistence.RubricJpaRepository;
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
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthorizationSecurityIntegrationTest {

    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private GrupoRepository grupoRepository;
    @Autowired private SimulationCaseJpaRepository caseRepository;
    @Autowired private CaseVersionJpaRepository versionRepository;
    @Autowired private SimulationNodeJpaRepository nodeRepository;
    @Autowired private SceneMapJpaRepository sceneMapRepository;
    @Autowired private SimulationAttemptJpaRepository attemptRepository;
    @Autowired private RubricJpaRepository rubricRepository;
    @Autowired private RubricCriterionJpaRepository criterionRepository;

    @Test
    void registerSoloPermiteAdmin() throws Exception {
        User admin = user("admin-register@test.local", UserRole.ADMIN, true);
        User profesor = user("prof-register@test.local", UserRole.PROFESOR, true);
        User estudiante = user("student-register@test.local", UserRole.ESTUDIANTE, true);

        assertDenied(postJson("/api/auth/register", null, createUserBody("public-register@test.local", UserRole.ESTUDIANTE)));
        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", bearer(token(profesor)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createUserBody("prof-forbidden-register@test.local", UserRole.ESTUDIANTE))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", bearer(token(estudiante)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createUserBody("student-forbidden-register@test.local", UserRole.ESTUDIANTE))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", bearer(token(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createUserBody("admin-created-register@test.local", UserRole.PROFESOR))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("admin-created-register@test.local"))
                .andExpect(jsonPath("$.data.role").value("PROFESOR"));
    }

    @Test
    void adminUsersPermisosCrudYNoExponePasswords() throws Exception {
        User admin = user("admin-users@test.local", UserRole.ADMIN, true);
        User profesor = user("prof-users@test.local", UserRole.PROFESOR, true);
        User estudiante = user("student-users@test.local", UserRole.ESTUDIANTE, true);

        assertAdminUsersDeniedFor(null, admin.getId());
        assertAdminUsersDeniedFor(profesor, admin.getId());
        assertAdminUsersDeniedFor(estudiante, admin.getId());

        String listResponse = mockMvc.perform(get("/api/admin/users").header("Authorization", bearer(token(admin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray())
                .andReturn().getResponse().getContentAsString();
        assertNoPasswordLeak(listResponse);

        String createResponse = mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", bearer(token(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createUserBody("admin-crud-created@test.local", UserRole.PROFESOR))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.email").value("admin-crud-created@test.local"))
                .andExpect(jsonPath("$.data.activo").value(true))
                .andReturn().getResponse().getContentAsString();
        assertNoPasswordLeak(createResponse);

        Long createdId = userRepository.findByEmail("admin-crud-created@test.local").orElseThrow().getId();
        String updateResponse = mockMvc.perform(put("/api/admin/users/{id}", createdId)
                        .header("Authorization", bearer(token(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "email", "admin-crud-updated@test.local",
                                "password", "NewPassword123!",
                                "nombre", "Crud",
                                "apellido", "Updated",
                                "role", "ESTUDIANTE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("admin-crud-updated@test.local"))
                .andExpect(jsonPath("$.data.role").value("ESTUDIANTE"))
                .andReturn().getResponse().getContentAsString();
        assertNoPasswordLeak(updateResponse);

        String statusResponse = mockMvc.perform(patch("/api/admin/users/{id}/status", createdId)
                        .header("Authorization", bearer(token(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("activo", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activo").value(false))
                .andReturn().getResponse().getContentAsString();
        assertNoPasswordLeak(statusResponse);
    }

    @Test
    void disabledUsersNoPuedenLoginNiReutilizarTokensPrevios() throws Exception {
        User active = user("active-login@test.local", UserRole.ADMIN, true);
        User disabled = user("disabled-login@test.local", UserRole.ADMIN, false);

        login("active-login@test.local", PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty());
        login("disabled-login@test.local", PASSWORD)
                .andExpect(status().isForbidden());

        String oldToken = token(active);
        active.setActivo(false);
        userRepository.saveAndFlush(active);

        assertDenied(getWithToken("/api/admin/users", oldToken));
        assertDenied(getWithToken("/api/admin/users", tokenForDeletedUser()));
        assertDenied(getWithToken("/api/admin/users", "token-invalido"));
    }

    @Test
    void reportesPorGrupoRespetanRolYProfesorAsignado() throws Exception {
        Fixture fixture = fixtureWithAttempts();

        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupA().getId())
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.grupoId").value(fixture.groupA().getId()));
        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupB().getId())
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.grupoId").value(fixture.groupB().getId()));

        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupA().getId())
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isOk());
        String forbiddenReport = mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupB().getId())
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isForbidden())
                .andReturn().getResponse().getContentAsString();
        assertNoPasswordLeak(forbiddenReport);
        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupB().getId())
                        .header("Authorization", bearer(token(fixture.profB()))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupA().getId())
                        .header("Authorization", bearer(token(fixture.profB()))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/reportes/grupo/{id}", fixture.groupA().getId())
                        .header("Authorization", bearer(token(fixture.studentA()))))
                .andExpect(status().isForbidden());
        assertDenied(getWithToken("/api/reportes/grupo/" + fixture.groupA().getId(), null));
    }

    @Test
    void dashboardReportesFiltraAgregadosPorProfesor() throws Exception {
        Fixture fixture = fixtureWithAttempts();

        String adminDashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(adminDashboard.contains(fixture.attemptA().getId().toString()));
        assertTrue(adminDashboard.contains(fixture.attemptB().getId().toString()));

        String profADashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.simulacionesCompletadas").value(1))
                .andReturn().getResponse().getContentAsString();
        assertTrue(profADashboard.contains(fixture.attemptA().getId().toString()));
        assertFalse(profADashboard.contains(fixture.attemptB().getId().toString()));

        String profBDashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.profB()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.simulacionesCompletadas").value(1))
                .andReturn().getResponse().getContentAsString();
        assertTrue(profBDashboard.contains(fixture.attemptB().getId().toString()));
        assertFalse(profBDashboard.contains(fixture.attemptA().getId().toString()));

        mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.studentA()))))
                .andExpect(status().isForbidden());
        assertDenied(getWithToken("/api/reportes/dashboard", null));
    }

    @Test
    void dashboardProfesorExcluyeIntentosAdminSistema() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        User adminActor = user("dashboard-admin-actor@test.local", UserRole.ADMIN, true);
        SimulationAttemptEntity adminAttempt = attempt(
                fixture.attemptA().getCaseVersion(),
                fixture.attemptA().getCurrentNode(),
                adminActor,
                99
        );
        adminActor.setNombre("Admin");
        adminActor.setApellido("Sistema");
        userRepository.saveAndFlush(adminActor);

        String profADashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(profADashboard.contains(fixture.attemptA().getId().toString()));
        assertFalse(profADashboard.contains(adminAttempt.getId().toString()));
        assertFalse(profADashboard.contains("Admin Sistema"));

        String adminDashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(adminDashboard.contains(adminAttempt.getId().toString()));
    }

    @Test
    void dashboardProfesorExcluyeAdminEnGrupoPorRol() throws Exception {
        User admin = user("dashboard-group-admin@test.local", UserRole.ADMIN, true);
        User prof = user("dashboard-group-prof@test.local", UserRole.PROFESOR, true);
        User student = user("dashboard-group-student@test.local", UserRole.ESTUDIANTE, true);
        Grupo group = group("Grupo admin mezclado", "G-ADM-" + UUID.randomUUID(), prof, student);
        group.getEstudiantes().add(admin);
        grupoRepository.saveAndFlush(group);

        SimulationCaseEntity simulationCase = new SimulationCaseEntity();
        simulationCase.setCode("ADM-" + UUID.randomUUID());
        simulationCase.setTitle("Caso admin en grupo");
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

        SimulationAttemptEntity studentAttempt = attempt(version, node, student, 75);
        SimulationAttemptEntity adminAttempt = attempt(version, node, admin, 95);
        admin.setNombre("Admin");
        admin.setApellido("Sistema");
        userRepository.saveAndFlush(admin);

        String dashboard = mockMvc.perform(get("/api/reportes/dashboard")
                        .header("Authorization", bearer(token(prof))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(dashboard.contains(studentAttempt.getId().toString()));
        assertFalse(dashboard.contains(adminAttempt.getId().toString()));
        assertFalse(dashboard.contains("Admin Sistema"));
    }

    @Test
    void instructorEndpointsFiltranIntentosPorGrupo() throws Exception {
        Fixture fixture = fixtureWithAttempts();

        String adminRecent = mockMvc.perform(get("/api/instructor/attempts/recent")
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(adminRecent.contains(fixture.attemptA().getId().toString()));
        assertTrue(adminRecent.contains(fixture.attemptB().getId().toString()));

        String profARecent = mockMvc.perform(get("/api/instructor/attempts/recent")
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(profARecent.contains(fixture.attemptA().getId().toString()));
        assertFalse(profARecent.contains(fixture.attemptB().getId().toString()));

        String profBRecent = mockMvc.perform(get("/api/instructor/attempts/recent")
                        .header("Authorization", bearer(token(fixture.profB()))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(profBRecent.contains(fixture.attemptB().getId().toString()));
        assertFalse(profBRecent.contains(fixture.attemptA().getId().toString()));

        mockMvc.perform(get("/api/instructor/attempts/{id}/trace", fixture.attemptA().getId())
                        .header("Authorization", bearer(token(fixture.admin()))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/instructor/attempts/{id}/trace", fixture.attemptA().getId())
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/instructor/attempts/{id}/trace", fixture.attemptB().getId())
                        .header("Authorization", bearer(token(fixture.profA()))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/instructor/attempts/{id}/trace", fixture.attemptA().getId())
                        .header("Authorization", bearer(token(fixture.studentA()))))
                .andExpect(status().isForbidden());
        assertDenied(getWithToken("/api/instructor/attempts/" + fixture.attemptA().getId() + "/trace", null));
    }

    @Test
    void instructorPuedeActualizarRubricaSinDuplicarPuntajes() throws Exception {
        Fixture fixture = fixtureWithAttempts();
        RubricFixture rubric = rubric(fixture.attemptA().getCaseVersion(), fixture.admin());

        Map<String, Object> firstBody = rubricBody(rubric, 3, 4, "Primera evaluacion");
        mockMvc.perform(post("/api/instructor/attempts/{id}/rubric-evaluation", fixture.attemptA().getId())
                        .header("Authorization", bearer(token(fixture.profA())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(firstBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalScore").value(7.0))
                .andExpect(jsonPath("$.data.scores.length()").value(2));

        Map<String, Object> updateBody = rubricBody(rubric, 5, 5, "Actualizacion formativa");
        mockMvc.perform(post("/api/instructor/attempts/{id}/rubric-evaluation", fixture.attemptA().getId())
                        .header("Authorization", bearer(token(fixture.profA())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(updateBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalScore").value(10.0))
                .andExpect(jsonPath("$.data.scores.length()").value(2));
    }

    private ResultActionsAdapter login(String email, String password) throws Exception {
        return new ResultActionsAdapter(mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("email", email, "password", password)))));
    }

    private MvcResult postJson(String url, String jwt, Object body) throws Exception {
        var builder = post(url).contentType(MediaType.APPLICATION_JSON).content(json(body));
        if (jwt != null) {
            builder.header("Authorization", bearer(jwt));
        }
        return mockMvc.perform(builder).andReturn();
    }

    private MvcResult getWithToken(String url, String jwt) throws Exception {
        var builder = get(url);
        if (jwt != null) {
            builder.header("Authorization", bearer(jwt));
        }
        return mockMvc.perform(builder).andReturn();
    }

    private MvcResult putJson(String url, String jwt, Object body) throws Exception {
        var builder = put(url).contentType(MediaType.APPLICATION_JSON).content(json(body));
        if (jwt != null) {
            builder.header("Authorization", bearer(jwt));
        }
        return mockMvc.perform(builder).andReturn();
    }

    private MvcResult patchJson(String url, String jwt, Object body) throws Exception {
        var builder = patch(url).contentType(MediaType.APPLICATION_JSON).content(json(body));
        if (jwt != null) {
            builder.header("Authorization", bearer(jwt));
        }
        return mockMvc.perform(builder).andReturn();
    }

    private void assertDenied(MvcResult result) throws Exception {
        assertTrue(Set.of(401, 403).contains(result.getResponse().getStatus()),
                "Expected 401/403 but was " + result.getResponse().getStatus());
        assertNoPasswordLeak(result.getResponse().getContentAsString());
    }

    private void assertAdminUsersDeniedFor(User user, Long existingUserId) throws Exception {
        String jwt = user == null ? null : token(user);
        assertDenied(getWithToken("/api/admin/users", jwt));
        assertDenied(postJson("/api/admin/users", jwt, createUserBody("denied-" + UUID.randomUUID() + "@test.local", UserRole.ESTUDIANTE)));
        assertDenied(putJson("/api/admin/users/" + existingUserId, jwt, Map.of(
                "email", "denied-update-" + UUID.randomUUID() + "@test.local",
                "password", "DeniedPass123!",
                "nombre", "Denied",
                "apellido", "Update",
                "role", "PROFESOR"
        )));
        assertDenied(patchJson("/api/admin/users/" + existingUserId + "/status", jwt, Map.of("activo", false)));
    }

    private void assertNoPasswordLeak(String response) {
        assertFalse(response.contains("password"));
        assertFalse(response.contains("passwordHash"));
        assertFalse(response.contains("hash"));
        assertFalse(response.contains(PASSWORD));
    }

    private Map<String, Object> createUserBody(String email, UserRole role) {
        return Map.of(
                "email", email,
                "password", PASSWORD,
                "nombre", "Nombre",
                "apellido", "Apellido",
                "role", role.name(),
                "activo", true
        );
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

    private String tokenForDeletedUser() {
        User deleted = user("deleted-token@test.local", UserRole.ADMIN, true);
        String token = token(deleted);
        userRepository.delete(deleted);
        userRepository.flush();
        return token;
    }

    private String bearer(String jwt) {
        return "Bearer " + jwt;
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private Fixture fixtureWithAttempts() {
        User admin = user("fixture-admin@test.local", UserRole.ADMIN, true);
        User profA = user("fixture-prof-a@test.local", UserRole.PROFESOR, true);
        User profB = user("fixture-prof-b@test.local", UserRole.PROFESOR, true);
        User studentA = user("fixture-student-a@test.local", UserRole.ESTUDIANTE, true);
        User studentB = user("fixture-student-b@test.local", UserRole.ESTUDIANTE, true);

        Grupo groupA = group("Grupo A", "G-A-" + UUID.randomUUID(), profA, studentA);
        Grupo groupB = group("Grupo B", "G-B-" + UUID.randomUUID(), profB, studentB);

        SimulationCaseEntity simulationCase = new SimulationCaseEntity();
        simulationCase.setCode("SEC-" + UUID.randomUUID());
        simulationCase.setTitle("Caso seguridad");
        simulationCase.setDescription("Caso minimo para pruebas de autorizacion");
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
        sceneMap.setMapKey("mapa-inicio");
        sceneMap.setTitle("Mapa inicio");
        sceneMapRepository.saveAndFlush(sceneMap);

        SimulationAttemptEntity attemptA = attempt(version, node, studentA, 80);
        SimulationAttemptEntity attemptB = attempt(version, node, studentB, 70);

        return new Fixture(admin, profA, profB, studentA, groupA, groupB, attemptA, attemptB);
    }

    private Grupo group(String nombre, String codigo, User profesor, User estudiante) {
        Grupo grupo = new Grupo();
        grupo.setNombre(nombre);
        grupo.setCodigo(codigo.substring(0, Math.min(codigo.length(), 30)));
        grupo.setProfesor(profesor);
        grupo.getEstudiantes().add(estudiante);
        return grupoRepository.saveAndFlush(grupo);
    }

    private SimulationAttemptEntity attempt(CaseVersionEntity version, SimulationNodeEntity node, User student, int score) {
        SimulationAttemptEntity attempt = new SimulationAttemptEntity();
        attempt.setId(UUID.randomUUID());
        attempt.setAttemptTokenHash(UUID.randomUUID().toString());
        attempt.setCaseVersion(version);
        attempt.setStudent(student);
        attempt.setCurrentNode(node);
        attempt.setStatus(AttemptStatus.COMPLETED);
        attempt.setAccumulatedScore(score);
        attempt.setStressIndex(10);
        attempt.setVictimRisk(20);
        attempt.setUserTrust(80);
        attempt.setEndedAt(LocalDateTime.now());
        return attemptRepository.saveAndFlush(attempt);
    }

    private RubricFixture rubric(CaseVersionEntity version, User createdBy) {
        RubricEntity rubric = new RubricEntity();
        rubric.setCaseVersion(version);
        rubric.setName("Rubrica test");
        rubric.setDescription("Rubrica para prueba de actualizacion");
        rubric.setCreatedBy(createdBy);
        rubric = rubricRepository.saveAndFlush(rubric);

        RubricCriterionEntity first = criterion(rubric, "PAP", "Contencion", 1);
        RubricCriterionEntity second = criterion(rubric, "ETICA", "Etica", 2);
        return new RubricFixture(rubric, first, second);
    }

    private RubricCriterionEntity criterion(RubricEntity rubric, String competency, String title, int order) {
        RubricCriterionEntity criterion = new RubricCriterionEntity();
        criterion.setRubric(rubric);
        criterion.setCompetency(competency);
        criterion.setTitle(title);
        criterion.setDescription("Criterio " + title);
        criterion.setMaxScore(5);
        criterion.setDisplayOrder(order);
        return criterionRepository.saveAndFlush(criterion);
    }

    private Map<String, Object> rubricBody(RubricFixture rubric, int firstScore, int secondScore, String comment) {
        return Map.of(
                "rubricId", rubric.rubric().getId(),
                "comment", comment,
                "scores", List.of(
                        Map.of("criterionId", rubric.first().getId(), "score", firstScore, "comment", "Primer criterio"),
                        Map.of("criterionId", rubric.second().getId(), "score", secondScore, "comment", "Segundo criterio")
                )
        );
    }

    private record Fixture(
            User admin,
            User profA,
            User profB,
            User studentA,
            Grupo groupA,
            Grupo groupB,
            SimulationAttemptEntity attemptA,
            SimulationAttemptEntity attemptB
    ) {}

    private record RubricFixture(
            RubricEntity rubric,
            RubricCriterionEntity first,
            RubricCriterionEntity second
    ) {}

    private record ResultActionsAdapter(org.springframework.test.web.servlet.ResultActions actions) {
        ResultActionsAdapter andExpect(org.springframework.test.web.servlet.ResultMatcher matcher) throws Exception {
            actions.andExpect(matcher);
            return this;
        }
    }
}
