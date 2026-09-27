-- =====================================================================
-- 0002_wb_adjuntos.deshacer.sql — lo contrario de 0002_wb_adjuntos.sql.
--
-- Deja wb-archivos como lo creó la 0001: 10 MB y solo imágenes. Los adjuntos
-- que ya estén subidos NO se borran (Supabase no revisa lo que ya hay), pero
-- no se podrán subir más: la Pizarra avisaría «no se pudo subir».
-- =====================================================================

update storage.buckets
set
  file_size_limit = 10485760,
  allowed_mime_types = array['image/*']
where id = 'wb-archivos';
