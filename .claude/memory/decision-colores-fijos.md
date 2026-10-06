---
name: decision-colores-fijos
description: 2026-10-06 (Plan 26 y 27) — paleta de colores nueva en TODOS los sitios sin excepción: «Fijos» (guardados en la base de datos, una lista por lápiz, una común y una de pálidos) y «Recientes», «Otro color…» abajo, etiqueta con nombre/código y papelera roja o chincheta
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
  `subrayador`), una `comun` (relleno, borde y color del texto de formas, flechas, tablas, iconos, gráficos, formas nuevas, láser,
  apuntes y el editor de Estilo salvo el fondo) y, desde el Plan 27, una `palidos` (resaltado, color del grupo, fondo del lienzo y
  el fondo del editor de Estilo: colores claros que no deben mezclarse con los demás; sin migración nueva, `lista` es texto libre).
  Así se ve igual en PC, tablet y móvil. Los colores «de siempre» de cada sitio NO se guardan: salen del Estilo y solo se
  guarda la diferencia (fijados y quitados). Tope: 12 fijados.
- **Etiqueta (B+):** al pasar el ratón (o tocar con el dedo) sale nombre + código (un clic lo copia → «Copiado») + papelera ROJA
  («Quitar de Fijos») en un fijo o chincheta («Fijar») en un reciente. Sobre «Sin relleno», «Automático» y «Otro color…» solo el
  nombre de siempre. **Sin botón de copiar aparte** (Alejandro, 2026-10-06 tarde: «haciendo click en el código ya se copia»).
- **Plan 27 (2026-10-06, «busco coherencia… este mismo sistema debe estar instalado en todos los sitios donde haya colores»):**
  el Plan 26 dejó cuatro paletas «cerradas» (Resaltado, Láser, Apuntes y, sin etiqueta, grupos y notas) por una decisión MÍA, no
  suya, y Alejandro lo vio al probar («chapuza de planeación»). Ahora no existe la paleta cerrada: `Colores` exige `lista` y
  `usados`. Elegidos por él sobre maqueta: el **Fondo del lienzo** del ☰ es una fila con su color que abre, al lado del menú, la
  paleta de los pálidos (5A, no la paleta dentro del menú); el editor de Estilo abre la paleta debajo de cada círculo. Pedidos
  sueltos suyos: fuera la fila «Colores de nota» del Relleno («la pizarra ya no tiene notas, eso lo eliminamos hace varias
  sesiones») y fuera el botón de copiar. «Recientes» por FAMILIA (`familiaDe`): un resaltado y el fondo de un grupo no salen en un
  Borde, ni el negro de una letra en un Resaltado.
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
- **How to apply:** un sitio nuevo con colores → `<Colores lista=… usados=…>` (los dos obligatorios; `palidos` para lo claro, `comun`
  para lo demás, la del lápiz en el estuche). Nunca una excepción «porque ahí no hace falta»: él busca coherencia total. Pruebas CF-… de CLAUDE.md,
  `npm run probar:colores`. Si algún día hay login, `propietario` de `wb_colores` separa las listas por cliente.
- **Ojo:** el número «Plan 25» ya era el de los paneles plegables; esto es el **26** (y su ampliación, el **27**).
- Relacionado: [[decision-paneles-plegables]], [[decision-coherencia]].
