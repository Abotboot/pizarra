-- =====================================================================
-- 0008_wb_colores.deshacer.sql — lo contrario de 0008_wb_colores.sql.
-- ⚠️ Borra la tabla y con ella los colores fijados y quitados de las 4 listas.
-- Las paletas vuelven a los colores de siempre (los del tema de cada pizarra).
-- =====================================================================

drop table if exists public.wb_colores;
