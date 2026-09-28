# 🔍 Auditorías — qué terreno se ha pisado ya

> **Léelo antes de proponer una auditoría nueva.** Dice por dónde empezar sin repetir
> terreno. Al terminar una auditoría, se le añade su ficha aquí.
>
> Para qué sirve: sin este archivo, cada auditoría vuelve a revisar lo mismo (lo fácil y lo
> visible) y nunca se llega a lo que nadie ha mirado nunca.

## Ficha de una auditoría (plantilla)

```markdown
## <N>. <Zona> — <YYYY-MM-DD>

**Método:** cómo se revisó (lectura, medición, gate, camino real ejecutado).
**Alcance:** qué ficheros/zonas entraron.
**FUERA:** qué se dejó explícitamente sin mirar, y por qué. ← lo más importante de la ficha
**Hallazgos:** qué salió, con su medición.
**Arreglado:** qué se corrigió (con enlace a la fila de `auto-blindaje.md` si la hay).
**Pendiente de decisión:** lo que se encontró pero no se tocó, y qué hay que decidir.
```

---

## 1. Las páginas (guardado, espejo, deshacer por página) — 2026-09-28

**Método:** revisión adversaria por un agente aparte, solo LEYENDO el código, buscando pérdidas
de datos y dibujos en la página equivocada; cada hallazgo, comprobado después en el código y,
los que se arreglaron, reproducido y medido en pizarras de pruebas (SQL + pestañas del 3200).
**Alcance:** `lib/pizarras.ts` («Páginas»), `lib/paginas.ts`, las rutas `paginas`,
`components/paginas/*`, los oyentes del cambio de página, y en vendor `pizarraCambiarPagina` y
`history.ts`.
**FUERA:** el resto del guardado de antes (`guardarPizarra`, solo para pestañas viejas), el
panel, los adjuntos por dentro y todo lo que no son las páginas. Las pruebas con ratón y teclado
de VERDAD con la pestaña a la vista (se hicieron con la pestaña oculta).
**Hallazgos:** 1 grave, 4 medios, 11 menores y 3 dudosos. Sin ningún camino de «dibujo en la
página equivocada» (la foto, `tomarPagina` y el cambio de escena van sin `await` en medio).
**Arreglado:** A1 el espejo podía poner lo del código viejo ENCIMA de otra página viva (fila en
`auto-blindaje.md`); M1 una respuesta perdida tras guardar daba un falso conflicto y la copia se
descartaba (fila); M2 una página borrada en otra pestaña seguía «Guardado» sin guardar (ahora
«Página borrada» y hay que elegir: «Recuperarla» o «Dejarla borrada»); M3 un conflicto en una
página paraba TODAS (ahora solo esa); M4 la miniatura de la página a la vista se rehacía con
cada guardado; B1 listas de respuestas viejas (número por petición); B2 ir a una página que se
está eliminando; B3 copias de otras páginas que no se subían hasta dibujar; B4 Escape guardaba
el título; B5 `cerrar()` dejaba la cola esperando; B7 el candado de otra pestaña no llegaba a
«soltar archivos»; B9 duplicar o pegar una página no cargada no hacía nada; B10 eliminar sin
conexión perdía lo último. B13 (menús bajo la franja) medido y descartado: el menú se recoloca
dentro del lienzo.
**Pendiente de decisión:** B6 (las copias del navegador son por pizarra y página, no por
pestaña: recargar una pestaña puede subir lo de otra y dar un 409 falso; ya pasaba antes de las
páginas), B8 (crear sin id desde el navegador: solo importa si algún día se reintenta solo),
B11 (el GET de las páginas escribe —el espejo— sin mirar el origen; sin login no hay nada que
proteger), B12 y B14 (improbables o de diseño).
