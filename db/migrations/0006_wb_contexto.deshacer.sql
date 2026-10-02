-- =====================================================================
-- 0006_wb_contexto.deshacer.sql — lo contrario de 0006_wb_contexto.sql.
--
-- ⚠️ Quita la columna contexto de wb_pizarras: se PIERDE el Contexto de todas
-- las pizarras (el dibujo y los Apuntes, no). A diferencia de la 0003, la
-- Pizarra SIGUE abriendo sin la columna (ningún `select` de abrir o listar la
-- pide): solo el panel «Contexto» y las herramientas `contexto_leer` y
-- `contexto_escribir` del MCP dirían «Falta aplicar la migración 0006».
-- =====================================================================

alter table public.wb_pizarras
  drop column if exists contexto;
