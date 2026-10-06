---
name: decision-colores-fijos
description: 2026-10-06 (Plan 26) — paleta de colores nueva en todas las barras: «Fijos» (guardados en la base de datos, una lista por lápiz y una común) y «Recientes», «Otro color…» abajo, etiqueta con nombre/código/copiar y papelera roja o chincheta
metadata:
  type: project
---

**Pedido y elegido sobre maquetas por Alejandro el 2026-10-06** (la conversación fue: «¿cuál es la diferencia entre estos 2
colores?» → «¿esos colores son fijos?, ¿no los puedo cambiar?» → opción C + «Otro color…» integrado → «¿se ve el mismo color
fijado en el PC y en la tablet?» → «lo de cada lápiz» → «¿se puede copiar el código?» → etiqueta B → «la X se confunde con cerrar,
mejor el cubo de la basura» → «roja»).

- **Estructura:** «Fijos» arriba, «Recientes» debajo y «Otro color…» (el de su captura, ancho completo) ABAJO del todo (C1).
  Elegir con «Otro color…» pone el color en «Recientes» ya puesto.
- **Qué se guarda y dónde:** en la base de datos, `wb_colores` (migración 0008): una lista por lápiz (`boligrafo`, `rotulador`,
  `subrayador`) y una `comun` (relleno, borde y color del texto de formas, flechas, tablas, iconos, gráficos, formas nuevas).
  Así se ve igual en PC, tablet y móvil. Los colores «de siempre» de cada sitio NO se guardan: salen del Estilo y solo se
  guarda la diferencia (fijados y quitados). Tope: 12 fijados.
- **Etiqueta (B+):** al pasar el ratón (o tocar con el dedo) sale nombre + código (un clic lo copia → «Copiado») + botón copiar +
  papelera ROJA («Quitar de Fijos») en un fijo o chincheta («Fijar») en un reciente. Sobre «Sin relleno», «Automático» y «Otro
  color…» solo el nombre de siempre. Paletas cerradas (Resaltado, Láser, Apuntes): solo copiar el código.
- **Lo que decidí yo y dije (no lo rechazó):** «Recuperar los de siempre» junto a «Fijos» (solo si quitaste alguno; no borra lo
  fijado); «Ya usados en esta pizarra» pasa a «Recientes»; los elegidos con «Otro color…» se guardan solo en ese aparato.
- **Why de los detalles técnicos que importan:**
  - Copiar en `http://100.79.70.74:3000` (sin candado, no existe `navigator.clipboard`): evento `copy` en `window` en captura
    con `stopImmediatePropagation`, porque Excalidraw atiende `copy` en `document` y pisa lo copiado con LO ELEGIDO (medido: decía
    «Copiado» y el portapapeles llevaba otra cosa). Copiar escribiendo dentro de una forma no cierra el editor (medido).
  - La etiqueta cuelga de la celda de su muestra (no de un portal) porque las ventanitas se cierran con cualquier clic fuera de
    su caja; `encajar.ts` la pasa debajo si no cabe encima y, en el móvil, se exime de la regla de las hojas. `limitesDe` corta
    al llegar a un ancestro `position: fixed` (si no, la barra que se desliza recortaba la etiqueta dentro de la hoja).
  - `fijar`/`quitar` llevan `deSiempre` (lo sabe el navegador, que tiene el Estilo; el servidor no): quitar uno fijado a mano solo
    sale de `fijados`; quitar uno de siempre se apunta en `quitados`; fijar uno de siempre quitado solo lo saca de `quitados` (no gasta
    uno de los 12). Lo encontró el revisor aparte (junto a 8 fallos menores, todos arreglados el mismo día).
- **How to apply:** un sitio nuevo con colores → `<Colores lista=…>` (sin `lista` = paleta cerrada). Pruebas CF-… de CLAUDE.md,
  `npm run probar:colores`. Si algún día hay login, `propietario` de `wb_colores` separa las listas por cliente.
- **Ojo:** el número «Plan 25» ya era el de los paneles plegables; esto es el **26**.
- Relacionado: [[decision-paneles-plegables]], [[decision-coherencia]].
