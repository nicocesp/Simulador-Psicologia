package com.psychosim.domain.reporte;

import com.psychosim.shared.ApiResponse;
import com.psychosim.domain.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('PROFESOR','ADMIN')")
public class ReporteController {

    private final ReporteService reporteService;

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<ReporteService.DashboardDTO>> dashboard(
            @AuthenticationPrincipal User usuario) {
        return ResponseEntity.ok(ApiResponse.ok(reporteService.getDashboard(usuario)));
    }

    @GetMapping("/grupo/{grupoId}")
    public ResponseEntity<ApiResponse<ReporteService.ReporteGrupoDTO>> reporGrupo(
            @PathVariable Long grupoId,
            @RequestParam(required = false) Long casoId,
            @RequestParam(required = false) Long caseVersionId,
            @AuthenticationPrincipal User usuario) {
        return ResponseEntity.ok(ApiResponse.ok(reporteService.generarReporteGrupo(grupoId, casoId, caseVersionId, usuario)));
    }

    @GetMapping("/grupo/{grupoId}/export")
    public ResponseEntity<byte[]> exportarCsv(
            @PathVariable Long grupoId,
            @RequestParam(required = false) Long casoId,
            @RequestParam(required = false) Long caseVersionId,
            @AuthenticationPrincipal User usuario) {
        String csv = reporteService.exportarCsv(grupoId, casoId, caseVersionId, usuario);
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"reporte-grupo-" + grupoId + ".csv\"")
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .body(bytes);
    }
}
