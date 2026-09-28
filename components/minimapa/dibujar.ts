import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { Caja } from "./geometria";

/**
 * Lo dibujado en el MINIMAPA, en SENCILLO: cada cosa con su forma y su color,
 * los textos sueltos como una raya y las imágenes (y las fichas de Adjuntar)
 * en gris. A ese tamaño no se distingue más, y es lo que hace el de AI Studio
 * (React Flow pinta cada nodo como un rectángulo relleno).
 * - Una forma con relleno que en el mapa sale pequeña (menos de 6 px), sin su
 *   borde: con cientos de cajitas, un borde de 1 px por caja se comía el
 *   relleno y el mapa salía casi negro (medido con 600 cajas).
 * - El texto DE DENTRO de una forma no se pinta: ya se ve la forma.
 *
 * No con `exportToCanvas` de Excalidraw (como las miniaturas de las páginas):
 * medido el 2026-09-28 con 1.855 cosas, rehacerlo paraba la pizarra 0,6 s
 * tras cada cambio (y 1,3 s al encenderlo), porque exportar vuelve a generar
 * el trazo de cada forma. Así son unos milisegundos.
 */

const TRANSPARENTE = /^(transparent|#[0-9a-f]{6}00|#[0-9a-f]{3}0)$/i;
const IMAGEN = "#c9c9d1";
const BORDE_DESDE = 6; // px de la imagen: más pequeña, una forma rellena va sin borde

const hayColor = (c: string | undefined): c is string => !!c && !TRANSPARENTE.test(c);

const esMarco = (e: ExcalidrawElement) => e.type === "frame" || e.type === "magicframe";

/**
 * Dibuja `elementos` (ya sin lo borrado ni lo escondido) en `ctx`, que mide lo
 * de `caja` a `escala` px por unidad de la pizarra. Los grupos (marcos) van
 * primero: su fondo está DEBAJO de lo de dentro (en la lista de Excalidraw,
 * los hijos de un marco van justo antes que él).
 */
export function dibujarSencillo(
  ctx: CanvasRenderingContext2D,
  elementos: readonly ExcalidrawElement[],
  caja: Caja,
  escala: number,
) {
  const px = 1 / escala; // un píxel de la imagen, en unidades de la pizarra
  ctx.setTransform(escala, 0, 0, escala, -caja.x * escala, -caja.y * escala);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const orden = [...elementos.filter(esMarco), ...elementos.filter((e) => !esMarco(e))];
  for (const e of orden) {
    const w = Math.max(Math.abs(e.width), px);
    const h = Math.max(Math.abs(e.height), px);
    const x = e.width < 0 ? e.x + e.width : e.x;
    const y = e.height < 0 ? e.y + e.height : e.y;
    ctx.save();
    ctx.globalAlpha = (e.opacity ?? 100) / 100;
    if (e.angle) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(e.angle);
      ctx.translate(-cx, -cy);
    }
    const trazo = Math.max(e.strokeWidth || 1, px);
    ctx.beginPath();
    switch (e.type) {
      case "text": {
        if (e.containerId) {
          ctx.restore();
          continue;
        }
        // una raya del color de la letra, un poco más baja que el texto
        ctx.globalAlpha *= 0.35;
        ctx.fillStyle = hayColor(e.strokeColor) ? e.strokeColor : "#1b1b1f";
        ctx.fillRect(x, y + h * 0.2, w, Math.max(h * 0.6, px));
        ctx.restore();
        continue;
      }
      case "image": {
        ctx.fillStyle = IMAGEN;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
        continue;
      }
      case "ellipse":
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        break;
      case "diamond":
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w / 2, y + h);
        ctx.lineTo(x, y + h / 2);
        ctx.closePath();
        break;
      case "line":
      case "arrow":
      case "freedraw": {
        const puntos = e.points;
        if (!puntos.length) break;
        ctx.moveTo(e.x + puntos[0][0], e.y + puntos[0][1]);
        for (let i = 1; i < puntos.length; i++) ctx.lineTo(e.x + puntos[i][0], e.y + puntos[i][1]);
        // un solo punto (un clic con el lápiz): un puntito
        if (puntos.length === 1) ctx.lineTo(e.x + puntos[0][0] + px / 4, e.y + puntos[0][1]);
        // una forma de dibujo (línea cerrada con relleno) se rellena
        if (puntos.length > 2 && hayColor(e.backgroundColor)) {
          ctx.closePath();
          ctx.fillStyle = e.backgroundColor;
          ctx.fill();
        }
        if (hayColor(e.strokeColor)) {
          ctx.strokeStyle = e.strokeColor;
          ctx.lineWidth = trazo;
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      default:
        // rectángulo, nota, grupo (marco) y lo que venga: su caja
        ctx.rect(x, y, w, h);
    }
    const relleno = hayColor(e.backgroundColor);
    if (relleno) {
      ctx.fillStyle = e.backgroundColor;
      ctx.fill();
    }
    if (hayColor(e.strokeColor) && (!relleno || esMarco(e) || Math.min(w, h) * escala >= BORDE_DESDE)) {
      ctx.strokeStyle = e.strokeColor;
      ctx.lineWidth = esMarco(e) ? px : trazo;
      ctx.stroke();
    }
    ctx.restore();
  }
}
