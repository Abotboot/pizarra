# Implement

Ejecuta un plan de `plans/`. Léelo entero, ejecuta cada paso en orden, verifica en runtime,
y reporta.

## Fase 1 — Entender
Lee el plan completo. Si hay preguntas abiertas o bloqueos, **para y pregunta** antes de
proceder.

## Fase 2 — Ejecutar
Sigue los Step-by-Step Tasks en orden exacto. Ficheros completos, no stubs. Lee antes de
modificar. Respeta las Golden Rules (nunca commit/push sin pedirlo; las migraciones se
escriben en el repo y se aplican solo si Alejandro lo pide).

## Fase 3 — Validar
Recorre la Validation Checklist **en runtime**, no solo con `tsc`/`lint`: corre el camino
real y mira la salida en la capa donde afirmas que funciona. **Compilar no es funcionar.**
Marca cada item; anota los que fallen en vez de callarlos.

## Fase 4 — Actualizar el plan
Cambia `Status: Draft` → `Implemented` y añade al final:
```markdown
## Implementation Notes
**Implemented:** <YYYY-MM-DD>
### Summary
### Deviations from Plan   (o "None")
### Issues Encountered     (o "None")
```

Y si hubo un fallo digno de no repetir, **añade su fila a `docs/auto-blindaje.md`** — con las
columnas «Qué se pensaba» y «Realidad» rellenas de verdad, y con la medición que lo cierra.

## Reporte
Resumen · ficheros cambiados · resultado de validación (runtime) · desviaciones · siguientes
pasos.
