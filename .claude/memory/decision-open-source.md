---
name: decision-open-source
description: 2026-11-30, el repo público y en serio para pedir Claude for Open Source — MIT, instalable con Supabase propio, CI, lo público en inglés, sin pararse a pedir OK
metadata:
  type: project
---

El 2026-11-30 Alejandro pidió dejar github.com/alejoo93/pizarra listo para solicitar **Claude for
Open Source** (6 meses de Claude Ultra). No cumple ningún criterio oficial (0 estrellas, un
mantenedor): se va por «apply anyway», así que lo que cuenta es que se vea serio, instalable y
mantenido, **sin inventar nada** (cada dato del repo, comprobable).

Decidido por él:
- Licencia **MIT** (frente a AGPL; se le explicó que un SaaS rival podría copiarla).
- La prueba de instalación, con la Supabase de imitación (no gastar en un proyecto de prueba).
- Contacto solo por GitHub (avisos privados de seguridad); su correo en ningún archivo nuevo.
- **Todo de corrida, sin pararse a pedir OK** («Solo párate si no puedes hacer algo»), también
  subir, juntar con `main`, publicar la release y abrir issues. Los posts y el formulario se
  quedan en borrador (`plans/lanzamiento.md`, `plans/formulario-claude-oss.md`): van con sus cuentas.

**Why:** el programa revisa el repo «en un minuto» al conectarlo; sin licencia no era open source.
**How to apply:** lo público (README, INSTALL, CONTRIBUTING, SECURITY, CHANGELOG, `.github/`) en
inglés y verdadero; un cambio que lo deje viejo (comandos, variables, funciones) se actualiza allí
también. El detalle técnico, en `CLAUDE.md` («Open source (2026-11-30)»). PRs a Excalidraw: los
decide él (`plans/excalidraw-upstream.md`; el mejor candidato, «huecos iguales» por debajo).

Relacionado: [[decision-mcp-tableros]], [[project_status]].
