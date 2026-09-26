-- =====================================================================
-- 0001_wb_guardado.deshacer.sql — lo contrario de 0001_wb_guardado.sql.
--
-- Sirve para volver atrás y es el último paso de la separación
-- (docs/separar-de-ai-studio.md). ⚠️ BORRA TODAS LAS PIZARRAS guardadas en
-- este proyecto: solo con permiso explícito de Alejandro, y en la separación,
-- solo DESPUÉS de comprobar que están copiadas en el proyecto nuevo.
--
-- El espacio de archivos wb-archivos NO se borra aquí: se vacía y se borra con
-- la herramienta de archivos de Supabase. Borrar sus filas desde SQL dejaría
-- los archivos de verdad huérfanos en el almacenamiento.
-- =====================================================================

drop table if exists public.wb_pizarras;
drop table if exists public.wb_carpetas;
