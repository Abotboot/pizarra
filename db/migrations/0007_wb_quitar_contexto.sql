-- =====================================================================
-- 0007_wb_quitar_contexto.sql — Pizarra: quitar el «Contexto» de cada pizarra.
-- Lo pidió Alejandro (2026-10-06): no le gustó y lo quiere fuera del todo, sin
-- restos. Quita la columna que añadió la 0006.
--
-- ⚠️ Se PIERDE lo que haya guardado en esa columna. Medido el 2026-10-06 antes
-- de aplicarla: 0 pizarras tenían nada (todas a `null`).
--
-- Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la Pizarra):
-- SOLO quita una columna de wb_pizarras. Ninguna tabla, función, disparador,
-- regla de acceso ni espacio de AI Studio.
--
-- Se deshace con 0007_wb_quitar_contexto.deshacer.sql (vuelve a poner la columna,
-- vacía).
-- APLICADA el 2026-10-06 (migración `0007_wb_quitar_contexto`), con AI Studio idéntico antes y después.
-- =====================================================================

alter table public.wb_pizarras
  drop column if exists contexto;
