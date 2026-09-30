-- =====================================================================
-- 0005_wb_estilos.deshacer.sql — lo contrario de 0005_wb_estilos.sql.
--
-- ⚠️ Borra la tabla wb_estilos: se PIERDEN los estilos creados por los
-- clientes (las pizarras no: sus colores y letras ya están en su dibujo). Antes,
-- quitar también su código (app/api/estilos, «Tuyos» del panel «Estilo»).
-- =====================================================================

drop table if exists public.wb_estilos;
