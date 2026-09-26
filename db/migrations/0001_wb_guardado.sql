-- =====================================================================
-- 0001_wb_guardado.sql — Pizarra: guardar las pizarras en Supabase.
-- Deja ya preparados carpetas, favoritas y papelera (los usa el plan 2) para
-- que la base de datos de AI Studio solo se toque UNA vez.
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la Pizarra):
-- SOLO crea objetos wb_ y el espacio de archivos wb-archivos. No toca ninguna
-- tabla, función, disparador, regla de acceso ni espacio de AI Studio, ni
-- apunta a ninguno. Sin funciones ni disparadores propios: la fecha de edición
-- la pone el servidor de la Pizarra.
--
-- Seguridad a nivel de fila ACTIVADA y SIN reglas: nadie entra salvo el
-- servidor de la Pizarra (clave de servidor). El navegador nunca habla con
-- Supabase. Cuando llegue el login (después de separar), llegarán las reglas.
--
-- Se deshace con 0001_wb_guardado.deshacer.sql.
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide.
-- =====================================================================

create table public.wb_carpetas (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (length(btrim(nombre)) between 1 and 120),
  creada_en      timestamptz not null default now(),
  actualizada_en timestamptz not null default now(),
  borrada_en     timestamptz  -- papelera: null = viva
);

create table public.wb_pizarras (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null default 'Sin título' check (length(btrim(nombre)) between 1 and 200),
  carpeta_id     uuid references public.wb_carpetas (id) on delete set null,
  favorita       boolean not null default false,
  -- El documento TAL CUAL lo prepara Excalidraw para base de datos
  -- (serializeAsJSON(…, "database")). Se guarda y se devuelve entero.
  documento      jsonb not null default '{"type":"excalidraw","version":2,"elements":[],"appState":{}}'::jsonb,
  -- Dónde lo dejaste: {scrollX, scrollY, zoom}. Excalidraw no lo guarda en BD.
  vista          jsonb,
  -- Para no pisar nunca en silencio: se guarda diciendo «partía de la N».
  version        bigint not null default 0,
  creada_en      timestamptz not null default now(),
  actualizada_en timestamptz not null default now(),
  borrada_en     timestamptz  -- papelera: null = viva
);

-- Listar por última edición (sin las de la papelera) y por carpeta.
create index wb_pizarras_recientes on public.wb_pizarras (actualizada_en desc) where borrada_en is null;
create index wb_pizarras_carpeta on public.wb_pizarras (carpeta_id);

alter table public.wb_carpetas enable row level security;
alter table public.wb_pizarras enable row level security;

-- Las imágenes de las pizarras: <id de pizarra>/<id de imagen>. Privado y sin
-- reglas de acceso (como results y uploads de AI Studio).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wb-archivos', 'wb-archivos', false, 10485760, array['image/*']);
