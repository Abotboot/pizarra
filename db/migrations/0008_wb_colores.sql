-- =====================================================================
-- 0008_wb_colores.sql — Pizarra: los COLORES FIJOS (Plan 26). Lo que el usuario
-- «fija» en las paletas de colores y lo que «quita» de los de siempre, para
-- verlo igual en el PC, la tablet y el móvil. Hay 4 listas, una fila por lista:
--   boligrafo, rotulador, subrayador  (una por lápiz del estuche de Dibujo)
--   comun                             (relleno, borde y color del texto de
--                                      formas, flechas, tablas, iconos, gráficos…)
-- Los colores «de siempre» de cada sitio NO están aquí: salen del tema de la
-- pizarra (components/temas/paletas.ts) y cambian con el Estilo. Aquí solo la
-- diferencia.
--
-- Forma de `datos` (la comprueba y la cambia el servidor, lib/colores.ts):
--   { "version": 1, "fijados": ["#rrggbb", …  hasta 12], "quitados": ["#rrggbb", … hasta 64] }
-- Lo que una versión futura guarde en `datos` y esta no conozca, sobrevive.
--
-- `rev` sube en cada cambio: el servidor escribe con `update … where rev = N`,
-- así dos aparatos a la vez no se pisan.
--
-- `propietario`: vacío HOY (no hay cuentas). Cuando llegue el login, cada cliente
-- tendrá sus listas (lib/pizarras.ts filtra en UN sitio). `not null default ''`
-- para que `unique (lista, propietario)` valga para una fila sin dueño.
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la
-- Pizarra): SOLO crea la tabla wb_colores. Ninguna tabla, función, disparador,
-- regla de acceso ni espacio de AI Studio. Sin claves foráneas a tablas que no
-- empiecen por wb_.
--
-- Se deshace con 0008_wb_colores.deshacer.sql (se pierden los colores fijados).
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide.
-- APLICADA el 2026-10-06 (migración `0008_wb_colores`), con AI Studio idéntico antes y después
-- (mismos hashes de tablas y filas, disparadores, funciones, políticas, espacios y archivos; solo
-- aparece la tabla nueva, vacía, y su aviso «RLS sin políticas», igual que las otras wb_).
-- =====================================================================

create table if not exists public.wb_colores (
  id uuid primary key default gen_random_uuid(),
  lista text not null check (length(btrim(lista)) between 1 and 40),
  datos jsonb not null default '{}'::jsonb,
  rev integer not null default 1,
  propietario text not null default '',
  creada_en timestamptz not null default now(),
  actualizada_en timestamptz not null default now(),
  unique (lista, propietario)
);

-- Como las demás tablas wb_: RLS activada y SIN reglas (solo la clave de
-- servidor de la Pizarra, en lib/pizarras.ts, puede leer y escribir).
alter table public.wb_colores enable row level security;
