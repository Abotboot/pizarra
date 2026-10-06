# Separar la Pizarra de AI Studio

> Hoy (2026-09-26) la Pizarra guarda sus datos **dentro del proyecto de Supabase de AI Studio**,
> para no pagar un proyecto más mientras no se sabe si dará dinero. Alejandro quiere poder
> separarla «sin complicaciones» el día que salga al público. Este documento es esa mudanza,
> escrita ANTES de necesitarla para que no dependa de acordarse.
>
> **Cuándo toca:** antes de abrir el registro de usuarios al público (Golden Rule #5).
> **Lo que la hace fácil:** la Golden Rule #7 — la Pizarra no depende de nada de AI Studio.
> Si alguien la rompe, esta guía deja de valer: revisar antes de empezar.

## Qué es de la Pizarra en el Supabase de AI Studio

| Objeto | Tipo |
|---|---|
| `public.wb_pizarras` | Tabla |
| `public.wb_carpetas` | Tabla |
| `public.wb_paginas` | Tabla (las páginas de cada pizarra, 2026-09-28; se borran con ella) |
| `public.wb_estilos` | Tabla (los estilos «Tuyos», Plan 20; migración 0005; sin claves foráneas) |
| `public.wb_colores` | Tabla (los colores fijos, Plan 26; migración 0008; una fila por lista, 5 como mucho desde el Plan 27; sin claves foráneas) |
| `wb-archivos` | Espacio de archivos (imágenes de las pizarras) |

**Nada más.** Si al separar aparece algo `wb_` que no está en esta lista, alguien se saltó la
Golden Rule #7: añadirlo aquí antes de seguir. La lista completa de lo creado está en
`db/migrations/` (todas las migraciones de la Pizarra empiezan por su número y `wb_`).

## Comprobación previa (5 minutos)

1. **Que nada de AI Studio apunte a la Pizarra ni al revés:** ninguna clave foránea entre
   tablas `wb_` y tablas que no lo sean (consulta a `information_schema.table_constraints`).
2. **Que el único usuario sea Alejandro.** Si ya hubiera más, hay que mudar también los
   usuarios: es el único paso delicado y no está cubierto aquí.
3. **Foto de AI Studio** (tablas y número de filas) para comparar al final.

## La mudanza

1. **Crear el proyecto nuevo** de Supabase para la Pizarra (unos 10 $/mes en el plan Pro).
2. **Aplicar en él las migraciones de `db/migrations/`**, en orden. Crean las tablas y el
   espacio de archivos vacíos. (La 0003 solo añade la columna `notas` a `wb_pizarras`, los
   «Apuntes»: sus datos viajan con la tabla en el paso 3, sin hacer nada aparte. La 0006 añadió
   una columna a `wb_pizarras` y la 0007 la quitó: aplicadas las dos, no queda nada.)
3. **Copiar los datos** de `wb_carpetas`, `wb_pizarras` y `wb_paginas`, en ese orden (las
   pizarras apuntan a las carpetas y las páginas a las pizarras), y después `wb_estilos` y
   `wb_colores` (no dependen de nada). Con `pg_dump --data-only -t public.wb_carpetas -t
   public.wb_pizarras -t public.wb_paginas -t public.wb_estilos -t public.wb_colores` desde el
   proyecto viejo y restaurar en el nuevo. (Desde el Plan 28 `wb_carpetas` apunta a sí misma
   —`padre_id`, las subcarpetas—: con `COPY`, que es lo que hace `pg_dump`, el orden de las filas
   da igual porque la clave foránea se comprueba al acabar; si se copiara fila a fila, primero las
   carpetas madre.)
4. **Copiar las imágenes** de `wb-archivos` con la herramienta de archivos de Supabase
   (listar y copiar cada objeto, misma ruta `<id de pizarra>/<id de imagen>`).
5. **Cambiar dos variables** en el `.env.local` de la Pizarra (y en el servidor donde esté
   publicada): `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, a las del proyecto nuevo.
6. **Comprobar:** abrir varias pizarras, con imágenes, y ver que están todas. Comparar el
   número de filas de las dos tablas entre el proyecto viejo y el nuevo.
7. **Solo entonces, y con permiso de Alejandro, borrar lo viejo** del proyecto de AI Studio:
   - Las tablas: primero `db/migrations/0008_wb_colores.deshacer.sql` y
     `db/migrations/0005_wb_estilos.deshacer.sql` (no dependen de nada), después
     `db/migrations/0004_wb_paginas.deshacer.sql` y al final
     `db/migrations/0001_wb_guardado.deshacer.sql` (al revés fallaría: las páginas apuntan a
     las pizarras).
   - El espacio de archivos: **con la herramienta de archivos de Supabase** (vaciarlo y
     borrarlo), no con SQL.
8. **Comprobar AI Studio:** la foto del principio tiene que coincidir con la de ahora.

## Por qué no hay nada más que hacer

Porque la Pizarra nunca habló con Supabase desde el navegador ni usó nada de AI Studio: todo
pasa por `lib/pizarras.ts`, y lo que ese archivo sabe de Supabase son esas dos variables.
