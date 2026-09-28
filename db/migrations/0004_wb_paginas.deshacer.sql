-- =====================================================================
-- 0004_wb_paginas.deshacer.sql — lo contrario de 0004_wb_paginas.sql.
--
-- ⚠️ PIERDE LAS PÁGINAS 2 Y SIGUIENTES de todas las pizarras (y los títulos y
-- candados de las páginas). La primera de cada una NO se pierde: está copiada
-- en wb_pizarras.documento (el «espejo»). Solo con permiso explícito de
-- Alejandro.
--
-- Va ANTES que 0001_wb_guardado.deshacer.sql: wb_paginas apunta a
-- wb_pizarras, y aquella borra wb_pizarras sin «cascade».
-- =====================================================================

drop table if exists public.wb_paginas;

alter table public.wb_pizarras
  drop column if exists pagina_espejo,
  drop column if exists version_espejo,
  drop column if exists version_pagina_espejo;
