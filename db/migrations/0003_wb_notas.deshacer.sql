-- =====================================================================
-- 0003_wb_notas.deshacer.sql — lo contrario de 0003_wb_notas.sql.
--
-- ⚠️ Quita la columna notas de wb_pizarras: se PIERDEN los apuntes de todas
-- las pizarras (el dibujo, no). Antes de ejecutarlo, quitar también su código
-- (la Pizarra la pide al abrir una pizarra: sin la columna, no abriría).
-- =====================================================================

alter table public.wb_pizarras
  drop column if exists notas;
