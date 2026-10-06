-- =====================================================================
-- 0009_wb_carpetas_padre.sql — Pizarra: SUBCARPETAS (Plan 28). Una carpeta puede
-- colgar de otra: `padre_id` (null = en la raíz). El árbol se calcula en el servidor
-- y el navegador (lib/carpetas.ts, PURO), con un tope de 5 niveles que también
-- comprueba el servidor al crear y al mover (lib/pizarras.ts).
--
-- Borrar una carpeta se lleva TODAS sus subcarpetas (`on delete cascade`, decisión
-- de Alejandro, 2026-10-06). Las PIZARRAS no se borran: `wb_pizarras.carpeta_id`
-- sigue en `on delete set null`, así que las de todo el subárbol vuelven a Inicio,
-- sin carpeta. La barra lateral avisa antes de cuántas subcarpetas se van.
--
-- ⚠️ La base de datos NO impide un ciclo (A dentro de B dentro de A): no hay
-- disparadores (Golden Rule #7) y un `check` no ve a las demás filas. Solo impide
-- «dentro de sí misma». Lo demás lo impide `motivoNoPuedeColgar` (lib/carpetas.ts)
-- en el servidor; y si alguna vez hubiera uno, la barra lateral no pierde carpetas.
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la Pizarra):
-- SOLO añade una columna a wb_carpetas, con una clave foránea a la propia
-- wb_carpetas. Ninguna tabla, función, disparador, regla de acceso ni espacio de
-- AI Studio. Al separar de AI Studio: copiar primero las carpetas madre (ver
-- docs/separar-de-ai-studio.md).
--
-- Se deshace con 0009_wb_carpetas_padre.deshacer.sql (las carpetas se quedan, planas).
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide, con foto de AI Studio
-- antes y después.
-- APLICADA el 2026-10-06 (migración `0009_wb_carpetas_padre`), con AI Studio idéntico antes y
-- después (mismos hashes de tablas, filas, disparadores, funciones, políticas, espacios y
-- archivos que no son wb_; los mismos 10 avisos «RLS sin políticas»). Solo cambia wb_carpetas:
-- la columna `padre_id` (las 2 carpetas de hoy, en la raíz), su restricción y su índice.
-- =====================================================================

alter table public.wb_carpetas
  add column if not exists padre_id uuid references public.wb_carpetas (id) on delete cascade;

-- Una carpeta no puede colgar de sí misma (lo único que un `check` ve).
alter table public.wb_carpetas
  drop constraint if exists wb_carpetas_padre_distinto;
alter table public.wb_carpetas
  add constraint wb_carpetas_padre_distinto check (padre_id is null or padre_id <> id);

-- Buscar las hijas de una carpeta y que el borrado en cascada no recorra la tabla entera.
create index if not exists wb_carpetas_padre on public.wb_carpetas (padre_id);
