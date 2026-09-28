-- =====================================================================
-- 0003_wb_notas.sql — Pizarra: los «Apuntes» de cada pizarra (sus notas
-- generales, como las «Notas» de Canva: texto con formato que NO se ve en
-- la pizarra). Una columna nueva en wb_pizarras, aparte del dibujo: así no
-- dependen de cómo se guarda el dibujo (que cambiará con las páginas).
--
-- Forma del JSON, lista para ampliarse por página sin tocar la base de datos:
--   { "version": 1, "general": <documento de TipTap> | null,
--     "paginas": { "<id de página>": <documento de TipTap> } }   (futuro)
-- null = nunca se escribió nada. Hasta 5.000 caracteres de texto (lo
-- comprueba el servidor de la Pizarra, app/api/pizarras/[id]/notas).
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la
-- Pizarra): SOLO añade una columna a wb_pizarras. Ninguna tabla, función,
-- disparador, regla de acceso ni espacio de AI Studio.
--
-- Se deshace con 0003_wb_notas.deshacer.sql.
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide (lo autorizó el
-- 2026-09-28, al empezar el Plan 10, «Apuntes»).
-- =====================================================================

alter table public.wb_pizarras
  -- Los apuntes de la pizarra (ver arriba). No se piden al listar (regla #8
  -- de la Pizarra): solo al abrir una.
  add column if not exists notas jsonb;
