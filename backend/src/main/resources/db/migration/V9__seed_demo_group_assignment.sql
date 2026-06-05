-- V9: Asociacion academica demo para trazabilidad docente.
-- Mantiene la regla de permisos existente: PROFESOR solo ve intentos de estudiantes
-- matriculados en sus grupos activos.

INSERT INTO grupos (nombre, codigo, profesor_id, activo, created_at)
SELECT
    'Grupo Demo SIEP',
    'DEMO-SIEP-01',
    u.id,
    TRUE,
    NOW()
FROM users u
WHERE u.email = 'profesora@psychosim.edu.co'
ON CONFLICT (codigo) DO UPDATE
SET profesor_id = EXCLUDED.profesor_id,
    activo = TRUE;

INSERT INTO grupo_estudiante (grupo_id, estudiante_id)
SELECT g.id, u.id
FROM grupos g
JOIN users u ON u.email = 'estudiante@psychosim.edu.co'
WHERE g.codigo = 'DEMO-SIEP-01'
ON CONFLICT (grupo_id, estudiante_id) DO NOTHING;
