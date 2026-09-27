-- =====================================================================
-- 0002_wb_adjuntos.sql — Pizarra: adjuntar vídeos, audios y documentos.
-- El espacio de archivos wb-archivos pasa de 10 MB y «solo imágenes» a
-- 500 MB y a admitir, además, los tipos EXACTOS que la Pizarra adjunta
-- (lib/adjuntos.ts: uno fijo por extensión; el servidor de la Pizarra pone
-- siempre ese, nunca el que dice el archivo).
--
-- 500 MB: como el espacio uploads de AI Studio, y el tope de Supabase para
-- todo el proyecto (mirado en su panel el 2026-09-27: «Global file size
-- limit: 500 MB»).
--
-- ⚠️ Vive en el proyecto de Supabase de AI STUDIO (Golden Rule #7 de la
-- Pizarra): SOLO cambia la fila de wb-archivos. Ninguna tabla, función,
-- disparador, regla de acceso ni espacio de AI Studio.
--
-- Se deshace con 0002_wb_adjuntos.deshacer.sql.
-- Se aplica vía MCP de Supabase SOLO si Alejandro lo pide (lo autorizó al
-- aprobar el plan de «Adjuntar», 2026-09-27).
-- =====================================================================

update storage.buckets
set
  file_size_limit = 524288000,
  allowed_mime_types = array[
    'image/*',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'audio/mpeg',
    'audio/wav',
    'audio/mp4',
    'audio/aac',
    'audio/ogg',
    'audio/flac',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown'
  ]
where id = 'wb-archivos';
