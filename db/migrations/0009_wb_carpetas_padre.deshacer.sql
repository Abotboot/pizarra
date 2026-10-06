-- =====================================================================
-- 0009_wb_carpetas_padre.deshacer.sql — lo contrario de 0009_wb_carpetas_padre.sql.
-- ⚠️ Quita `padre_id`: las carpetas se quedan, pero PLANAS (se pierde cuál colgaba de
-- cuál). Ninguna carpeta ni pizarra se borra. Hacerlo ANTES de quitar el código del
-- Plan 28, o el panel pedirá una columna que ya no existe.
-- =====================================================================

drop index if exists public.wb_carpetas_padre;
alter table public.wb_carpetas drop constraint if exists wb_carpetas_padre_distinto;
alter table public.wb_carpetas drop column if exists padre_id;
