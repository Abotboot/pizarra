-- =====================================================================
-- 0005_wb_estilos.sql — Pizarra: los ESTILOS del cliente (Plan 20). Un
-- estilo es un tema de colores (por papel) y, si quiere, sus letras; se crea
-- en el panel «Estilo» del ☰ de una pizarra («Crear el tuyo», «Duplicar»,
-- «Guardar el estilo de esta pizarra») y sirve para cualquier pizarra y para
-- las plantillas. Los de fábrica (Pizarra, Nico y los 7 temas) NO están aquí:
-- viven en el código (lib/estilos/modelo.ts) y son intocables.
--
-- Forma de `datos` (la comprueba el servidor de la Pizarra, app/api/estilos):
--   { "id", "nombre", "propio": true, "tema": { fondo, superficie, tinta,
--     gris, grisClaro, claros[6], medios[6], fuertes[6] },
--     "letras": { "titulo", "cuerpo" } | null, "acento": 0-5 }
--
-- `propietario`: vacío HOY (no hay cuentas). Cuando llegue el login, cada
-- cliente verá solo los suyos (lib/pizarras.ts filtra en UN sitio).
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la
-- Pizarra): SOLO crea la tabla wb_estilos. Ninguna tabla, función,
-- disparador, regla de acceso ni espacio de AI Studio. Sin claves foráneas a
-- tablas que no empiecen por wb_.
--
-- Se deshace con 0005_wb_estilos.deshacer.sql.
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide.
-- =====================================================================

create table if not exists public.wb_estilos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  -- el estilo entero (ver arriba)
  datos jsonb not null,
  -- de quién es (hoy, de nadie: sin cuentas)
  propietario text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index if not exists wb_estilos_nombre on public.wb_estilos (nombre);

-- Como las demás tablas wb_: RLS activada y SIN reglas (solo la clave de
-- servidor de la Pizarra, en lib/pizarras.ts, puede leer y escribir).
alter table public.wb_estilos enable row level security;
