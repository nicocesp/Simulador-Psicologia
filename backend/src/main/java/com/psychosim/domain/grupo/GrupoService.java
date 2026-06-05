package com.psychosim.domain.grupo;

import com.psychosim.domain.user.User;
import com.psychosim.domain.user.UserRepository;
import com.psychosim.domain.user.UserRole;
import com.psychosim.shared.ConflictException;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GrupoService {

    private final GrupoRepository grupoRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<GrupoDTO> listarDeProfesor(Long profesorId) {
        return grupoRepository.findByProfesorIdAndActivoTrue(profesorId)
                .stream().map(GrupoDTO::from).toList();
    }

    @Transactional
    public GrupoDTO crear(String nombre, String codigo, User profesor) {
        if (grupoRepository.existsByCodigo(codigo)) {
            throw new IllegalArgumentException("Ya existe un grupo con el código: " + codigo);
        }
        Grupo grupo = new Grupo();
        grupo.setNombre(nombre);
        grupo.setCodigo(codigo);
        grupo.setProfesor(profesor);
        return GrupoDTO.from(grupoRepository.save(grupo));
    }

    @Transactional
    public GrupoDTO agregarEstudiante(Long grupoId, String email, User actor) {
        Grupo grupo = grupoRepository.findById(grupoId)
                .orElseThrow(() -> new EntityNotFoundException("Grupo no encontrado"));
        validarAccesoGrupo(grupo, actor);

        String normalizedEmail = email == null ? "" : email.trim();
        if (normalizedEmail.isBlank()) {
            throw new IllegalArgumentException("El correo es obligatorio");
        }

        User estudiante = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new EntityNotFoundException("No existe un usuario con ese correo."));
        if (estudiante.getRole() != UserRole.ESTUDIANTE) {
            throw new IllegalArgumentException("El usuario existe, pero no tiene rol estudiante.");
        }
        if (!estudiante.isActivo()) {
            throw new IllegalArgumentException("El usuario está inactivo.");
        }
        boolean alreadyMember = grupo.getEstudiantes().stream()
                .anyMatch(member -> member.getId().equals(estudiante.getId()));
        if (alreadyMember) {
            throw new ConflictException("El estudiante ya pertenece a este grupo.");
        }

        grupo.getEstudiantes().add(estudiante);
        return GrupoDTO.from(grupoRepository.save(grupo));
    }

    private void validarAccesoGrupo(Grupo grupo, User actor) {
        if (actor.getRole() == UserRole.ADMIN) {
            return;
        }
        if (actor.getRole() == UserRole.PROFESOR
                && grupo.isActivo()
                && grupo.getProfesor().getId().equals(actor.getId())) {
            return;
        }
        throw new AccessDeniedException("No tiene permisos para modificar este grupo");
    }

    public record GrupoDTO(Long id, String nombre, String codigo, int totalEstudiantes) {
        static GrupoDTO from(Grupo g) {
            return new GrupoDTO(g.getId(), g.getNombre(), g.getCodigo(), g.getEstudiantes().size());
        }
    }
}
