-- =====================================================================
-- 0007_wb_quitar_contexto.deshacer.sql — lo contrario de 0007_wb_quitar_contexto.sql.
-- Vuelve a poner la columna `contexto` de wb_pizarras, VACÍA (lo que tuviera se
-- perdió al quitarla). El código que la usaba ya no está en el repositorio
-- (`git log` lo tiene).
-- =====================================================================

alter table public.wb_pizarras
  add column if not exists contexto jsonb;
