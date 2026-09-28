-- =====================================================================
-- 0004_wb_paginas.sql — Pizarra: las PÁGINAS de cada pizarra (como Canva).
-- Cada página es un dibujo aparte, con su vista (zoom y sitio), su título, su
-- candado y su versión (para no pisar otra pestaña). Plan aprobado por
-- Alejandro el 2026-09-28 (opción A: páginas de verdad en Supabase).
--
-- SOLO AÑADE: no copia ni toca ningún dato. Una pizarra de antes crea su
-- página 1 al abrirse con el código nuevo (con el MISMO id de la pizarra), y
-- el código de antes sigue funcionando igual, porque la primera página se
-- copia también en wb_pizarras.documento (el «espejo», abajo).
--
-- El «espejo» (3 columnas nuevas de wb_pizarras): cada vez que cambia el
-- dibujo de la PRIMERA página, el servidor de la Pizarra lo copia en
-- wb_pizarras (documento, vista, version+1) y apunta aquí qué página y qué
-- versiones copió. Si luego la versión de wb_pizarras no es la del espejo,
-- escribió otra cosa (el código de antes, una pestaña vieja): al abrir se pone
-- al día o entra como una página «Recuperada». Nunca se pisa nada.
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la
-- Pizarra): SOLO crea wb_paginas y añade columnas a wb_pizarras. Ninguna
-- tabla, función, disparador, regla de acceso ni espacio de AI Studio.
-- Seguridad a nivel de fila ACTIVADA y SIN reglas (como las demás wb_).
--
-- Se deshace con 0004_wb_paginas.deshacer.sql (⚠️ pierde las páginas 2 y
-- siguientes). Se aplica vía MCP de Supabase SOLO si Alejandro lo pide (lo
-- autorizó al aprobar el plan de las páginas, 2026-09-28).
-- =====================================================================

create table public.wb_paginas (
  -- La página 1 de una pizarra de antes lleva el MISMO id que la pizarra: así
  -- crearla dos veces a la vez choca y queda una sola.
  id             uuid primary key default gen_random_uuid(),
  -- Se borra con su pizarra (eliminar para siempre).
  pizarra_id     uuid not null references public.wb_pizarras (id) on delete cascade,
  -- Número con decimales: mover una página es cambiar SOLO la suya (a medio
  -- camino entre sus vecinas). Empate: decide el id.
  orden          double precision not null,
  titulo         text not null default '' check (length(titulo) <= 120),
  -- «Bloquear la página»: de solo mirar.
  bloqueada      boolean not null default false,
  -- El dibujo, TAL CUAL lo prepara Excalidraw para base de datos (como
  -- wb_pizarras.documento). Se guarda y se devuelve entero.
  documento      jsonb not null default '{"type":"excalidraw","version":2,"elements":[],"appState":{}}'::jsonb,
  -- Dónde la dejaste: {scrollX, scrollY, zoom}. Cada página, el suyo.
  vista          jsonb,
  -- Para no pisar nunca en silencio: se guarda diciendo «partía de la N».
  version        bigint not null default 0,
  creada_en      timestamptz not null default now(),
  actualizada_en timestamptz not null default now(),
  -- «Eliminar la página»: se esconde (el «Deshacer» la recupera tal cual).
  -- Se borra de verdad con su pizarra.
  borrada_en     timestamptz
);

-- Las páginas vivas de una pizarra, en orden.
create index wb_paginas_pizarra on public.wb_paginas (pizarra_id, orden) where borrada_en is null;

alter table public.wb_paginas enable row level security;

alter table public.wb_pizarras
  -- El espejo (ver arriba): qué página se copió en `documento`, con qué
  -- versión quedó wb_pizarras y qué versión tenía la página. null = aún no.
  add column if not exists pagina_espejo         uuid,
  add column if not exists version_espejo        bigint,
  add column if not exists version_pagina_espejo bigint;
