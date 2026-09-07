# Create Plan

Crea un plan de implementación detallado en `plans/YYYY-MM-DD-{nombre-kebab}.md`.
**Planeas, no implementas.**

## Investigación previa
1. Lee `CLAUDE.md`, `.claude/memory/` y el plan activo.
2. Estudia el código/zona afectada y sigue los patrones existentes.
3. Respeta las Golden Rules. En especial la **#1** (agotar la configuración antes de tocar el
   código de Excalidraw) y la **#2** (comprobar que la pieza no exista ya antes de
   construirla): las dos se saltan sin querer justo en la fase de planear.
4. Si el plan toca una zona con filas en `docs/auto-blindaje.md`, léelas antes.

## Formato del plan
```markdown
# Plan: <título>
**Created:** <YYYY-MM-DD>  ·  **Status:** Draft  ·  **Request:** <resumen 1 línea>

## Overview — qué logra y por qué importa
## Current State — estructura relevante + gaps
## Proposed Changes — resumen · nuevos ficheros (tabla) · ficheros a modificar (tabla)
## Design Decisions — decisiones + razón · alternativas descartadas · preguntas abiertas
## El techo — qué NO arregla esto, y en qué caso se rompería
## Step-by-Step Tasks — pasos en orden, con Acciones y Ficheros afectados
## Connections & Dependencies
## Validation Checklist — cómo verificar (runtime, no solo typecheck)
## Success Criteria
```

## Reporte
Resume el plan, lista preguntas abiertas, da la ruta del fichero, y recuerda
`/implement plans/…`.
