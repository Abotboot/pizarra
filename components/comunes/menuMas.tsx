import {
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconBrush,
  IconClipboard,
  IconCopy,
  IconHighlightOff,
  IconTrash,
} from "@tabler/icons-react";
import type { ReactNode } from "react";

/**
 * Lo que hay en el «⋯» de CUALQUIER barra (2026-09-29, auditoría de
 * coherencia): los mismos nombres, los mismos iconos y el mismo orden en
 * todas, y «Eliminar» al final y en rojo (decisión 2 A de Alejandro).
 *
 * - `conEstilo`: «Copiar estilo» y «Pegar estilo», donde lo elegido tiene
 *   estilo que copiar (formas, textos, notas, flechas, trazos a mano).
 * - `soloDuplicarYEliminar`: el grupo, que va SIEMPRE debajo de lo suyo (traerlo
 *   al frente taparía lo de dentro) y no tiene estilo que copiar.
 * - `quitarResaltado` (Plan 23): «Quitar resaltado» (`ACCION_QUITAR_RESALTADO`),
 *   donde el subrayador dejó algo resaltado que no se quita con un botón
 *   propio: el nombre de un grupo y los textos de un gráfico. Quien pinta el
 *   menú sabe qué hacer con esa acción (no es de Excalidraw).
 *
 * Los nombres son los del clic derecho (vendor locales/es-ES.json), para que
 * la misma orden se llame igual en los dos menús.
 */
export type OpcionMas = { accion: string; texto: string; icono: ReactNode; peligro?: boolean };

/** La acción de «Quitar resaltado»: no es de Excalidraw, la hace quien pinta el menú. */
export const ACCION_QUITAR_RESALTADO = "pizarraQuitarResaltado";

export const opcionesMas = ({
  conEstilo = false,
  soloDuplicarYEliminar = false,
  quitarResaltado = false,
}: { conEstilo?: boolean; soloDuplicarYEliminar?: boolean; quitarResaltado?: boolean } = {}): OpcionMas[] => [
  { accion: "duplicateSelection", texto: "Duplicar", icono: <IconCopy /> },
  ...(soloDuplicarYEliminar
    ? []
    : [
        ...(conEstilo
          ? [
              { accion: "copyStyles", texto: "Copiar estilo", icono: <IconBrush /> },
              { accion: "pasteStyles", texto: "Pegar estilo", icono: <IconClipboard /> },
            ]
          : []),
        { accion: "bringToFront", texto: "Traer al frente", icono: <IconArrowBarToUp /> },
        { accion: "sendToBack", texto: "Enviar al fondo", icono: <IconArrowBarToDown /> },
      ]),
  ...(quitarResaltado
    ? [{ accion: ACCION_QUITAR_RESALTADO, texto: "Quitar resaltado", icono: <IconHighlightOff /> }]
    : []),
  { accion: "deleteSelectedElements", texto: "Eliminar", icono: <IconTrash />, peligro: true },
];
