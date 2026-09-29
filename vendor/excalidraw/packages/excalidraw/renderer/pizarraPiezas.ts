/**
 * PIZARRA (Plan 13): el PINTADO de las piezas de «Más elementos» (icono,
 * gráfico, tabla: element/pizarraPiezas.ts). Para Excalidraw son rectángulos;
 * en vez de su rectángulo se pinta esto, en el lienzo (`pizarraPintarPieza`,
 * desde renderElement.ts) y en el SVG (`pizarraPiezaEnSvg`, desde
 * staticSvgScene.ts). Lo que dibujan los gráficos y las tablas sale de sus
 * cuentas (pizarraGrafico.ts, pizarraTabla.ts), iguales en los dos.
 *
 * En las coordenadas de la caja (0, 0 arriba a la izquierda): quien llama ya
 * ha movido y girado el lienzo a la pieza.
 */

import { getFontFamilyString } from "../utils";
import {
  pizarraIconoDe,
  pizarraLetraDePieza,
  pizarraPiezaDe,
} from "../element/pizarraPiezas";
import {
  pizarraGraficoDe,
  pizarraGraficoDibujo,
} from "../element/pizarraGrafico";
import { pizarraTablaDe, pizarraTablaDibujo } from "../element/pizarraTabla";
import { pizarraLetra } from "../element/pizarraDibujo";
import type { PizarraTrazo } from "../element/pizarraDibujo";
import { pizarraAsegurarLetra } from "../element/richText";

import type { NonDeletedExcalidrawElement } from "../element/types";

const SVG_NS = "http://www.w3.org/2000/svg";

let medidor: CanvasRenderingContext2D | null = null;

const fuente = (
  familia: number,
  tam: number,
  negrita?: boolean,
  cursiva?: boolean,
) =>
  `${cursiva ? "italic " : ""}${negrita ? "bold " : ""}${tam}px ${getFontFamilyString(
    { fontFamily: familia },
  )}`;

/**
 * Medir con la letra de verdad (un lienzo aparte, siempre el mismo). También
 * la usa la Pizarra (el editor de la tabla, para saber cuánto crece una fila).
 */
export const pizarraLetraDeFamilia = (familia: number) =>
  pizarraLetra((texto, tam, negrita, cursiva) => {
    medidor ??= document.createElement("canvas").getContext("2d");
    if (!medidor) {
      return texto.length * tam * 0.55;
    }
    medidor.font = fuente(familia, tam, negrita, cursiva);
    return medidor.measureText(texto).width;
  });

/** Lo que dibuja un gráfico o una tabla (o `null` si no es ninguno). */
const trazosDe = (
  element: NonDeletedExcalidrawElement,
): { trazos: PizarraTrazo[]; familia: number } | null => {
  const familia = pizarraLetraDePieza(element);
  if (familia === null) {
    return null;
  }
  const letra = pizarraLetraDeFamilia(familia);
  const grafico = pizarraGraficoDe(element);
  if (grafico) {
    return {
      trazos: pizarraGraficoDibujo(
        grafico,
        element.width,
        element.height,
        element.strokeColor,
        letra,
      ),
      familia,
    };
  }
  const tabla = pizarraTablaDe(element);
  if (tabla) {
    return {
      trazos: pizarraTablaDibujo(
        tabla,
        element.width,
        element.height,
        element.strokeColor,
        element.backgroundColor === "transparent"
          ? "#ffffff"
          : element.backgroundColor,
        letra,
      ),
      familia,
    };
  }
  return null;
};

/** Un trozo de tarta o de anillo (0 = arriba, en el sentido del reloj). */
const sectorPath = (t: Extract<PizarraTrazo, { t: "sector" }>) => {
  const punto = (r: number, a: number) =>
    [t.x + r * Math.sin(a), t.y - r * Math.cos(a)] as const;
  const completo = t.hasta - t.desde >= Math.PI * 2 - 1e-9;
  const grande = t.hasta - t.desde > Math.PI ? 1 : 0;
  if (completo) {
    // un círculo entero (o anillo): dos medias vueltas
    const [ax, ay] = punto(t.r, 0);
    const [bx, by] = punto(t.r, Math.PI);
    let d = `M ${ax} ${ay} A ${t.r} ${t.r} 0 1 1 ${bx} ${by} A ${t.r} ${t.r} 0 1 1 ${ax} ${ay} Z`;
    if (t.r0 > 0) {
      const [cx, cy] = punto(t.r0, 0);
      const [ex, ey] = punto(t.r0, Math.PI);
      d += ` M ${cx} ${cy} A ${t.r0} ${t.r0} 0 1 0 ${ex} ${ey} A ${t.r0} ${t.r0} 0 1 0 ${cx} ${cy} Z`;
    }
    return d;
  }
  const [x1, y1] = punto(t.r, t.desde);
  const [x2, y2] = punto(t.r, t.hasta);
  if (t.r0 > 0) {
    const [x3, y3] = punto(t.r0, t.hasta);
    const [x4, y4] = punto(t.r0, t.desde);
    return `M ${x1} ${y1} A ${t.r} ${t.r} 0 ${grande} 1 ${x2} ${y2} L ${x3} ${y3} A ${t.r0} ${t.r0} 0 ${grande} 0 ${x4} ${y4} Z`;
  }
  return `M ${t.x} ${t.y} L ${x1} ${y1} A ${t.r} ${t.r} 0 ${grande} 1 ${x2} ${y2} Z`;
};

const pintarTrazos = (
  context: CanvasRenderingContext2D,
  trazos: readonly PizarraTrazo[],
  familia: number,
) => {
  const alfa = context.globalAlpha;
  for (const t of trazos) {
    context.save();
    context.globalAlpha = alfa * (("opacidad" in t && t.opacidad) || 1);
    switch (t.t) {
      case "rect": {
        context.beginPath();
        if (t.radio && context.roundRect) {
          context.roundRect(t.x, t.y, t.ancho, t.alto, t.radio);
        } else {
          context.rect(t.x, t.y, t.ancho, t.alto);
        }
        if (t.relleno) {
          context.fillStyle = t.relleno;
          context.fill();
        }
        if (t.borde) {
          context.strokeStyle = t.borde;
          context.lineWidth = t.grosor ?? 1;
          context.stroke();
        }
        break;
      }
      case "linea": {
        context.beginPath();
        t.puntos.forEach(([x, y], i) =>
          i ? context.lineTo(x, y) : context.moveTo(x, y),
        );
        context.strokeStyle = t.color;
        context.lineWidth = t.grosor;
        context.lineJoin = "round";
        context.lineCap = "round";
        if (t.discontinua) {
          context.setLineDash([t.grosor * 3, t.grosor * 3]);
        }
        context.stroke();
        break;
      }
      case "circulo": {
        context.beginPath();
        context.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        context.fillStyle = t.relleno;
        context.fill();
        if (t.borde) {
          context.strokeStyle = t.borde;
          context.lineWidth = t.grosor ?? 1;
          context.stroke();
        }
        break;
      }
      case "sector": {
        const camino = new Path2D(sectorPath(t));
        context.fillStyle = t.relleno;
        context.fill(camino, "evenodd");
        if (t.borde) {
          context.strokeStyle = t.borde;
          context.lineWidth = 1.5;
          context.lineJoin = "round";
          context.stroke(camino);
        }
        break;
      }
      case "texto": {
        if (t.recorte) {
          context.beginPath();
          context.rect(t.recorte.x, t.recorte.y, t.recorte.ancho, t.recorte.alto);
          context.clip();
        }
        const f = fuente(familia, t.tam, t.negrita, t.cursiva);
        pizarraAsegurarLetra(f, t.texto);
        context.font = f;
        context.fillStyle = t.color;
        context.textAlign = t.alinear;
        context.textBaseline = t.base;
        context.fillText(t.texto, t.x, t.y);
        break;
      }
    }
    context.restore();
  }
};

/** ¿Un relleno que se ve? (ni vacío ni transparente, ni con alfa 00) */
const pizarraConRelleno = (color: string) =>
  !!color && color !== "transparent" && !/^#[0-9a-f]{6}00$/i.test(color);

/**
 * Pinta una pieza en el lienzo (ya movido a su caja). `false` si no es una
 * pieza: entonces se pinta como el rectángulo que es.
 */
export const pizarraPintarPieza = (
  element: NonDeletedExcalidrawElement,
  context: CanvasRenderingContext2D,
): boolean => {
  const pieza = pizarraPiezaDe(element);
  if (!pieza) {
    return false;
  }
  if (pieza === "icono") {
    const icono = pizarraIconoDe(element);
    if (!icono) {
      return true;
    }
    const alfa = context.globalAlpha;
    context.save();
    context.scale(element.width / 256, element.height / 256);
    // PIZARRA (2026-09-29): el «Relleno» del icono, debajo de sus líneas
    if (icono.dentro?.length && pizarraConRelleno(element.backgroundColor)) {
      context.fillStyle = element.backgroundColor;
      for (const d of icono.dentro) {
        context.fill(new Path2D(d));
      }
    }
    context.fillStyle = element.strokeColor;
    for (const trazo of icono.trazos) {
      const [d, opacidad] = typeof trazo === "string" ? [trazo, 1] : trazo;
      context.globalAlpha = alfa * opacidad;
      context.fill(new Path2D(d));
    }
    context.restore();
    return true;
  }
  const hecho = trazosDe(element);
  if (hecho) {
    pintarTrazos(context, hecho.trazos, hecho.familia);
  }
  return true;
};

/**
 * La pieza en SVG (en las coordenadas de su caja), o `null` si no es una
 * pieza. Los recortes de las casillas llevan el id de la pieza.
 */
export const pizarraPiezaEnSvg = (
  element: NonDeletedExcalidrawElement,
  documento: Document,
): SVGElement | null => {
  const pieza = pizarraPiezaDe(element);
  if (!pieza) {
    return null;
  }
  const g = documento.createElementNS(SVG_NS, "g");
  const nodo = (nombre: string, atributos: Record<string, string | number | undefined>) => {
    const n = documento.createElementNS(SVG_NS, nombre);
    for (const [clave, valor] of Object.entries(atributos)) {
      if (valor !== undefined) {
        n.setAttribute(clave, `${valor}`);
      }
    }
    return n;
  };
  if (pieza === "icono") {
    const icono = pizarraIconoDe(element);
    if (icono) {
      const dentro = nodo("g", {
        transform: `scale(${element.width / 256} ${element.height / 256})`,
        fill: element.strokeColor,
      });
      if (icono.dentro?.length && pizarraConRelleno(element.backgroundColor)) {
        for (const d of icono.dentro) {
          dentro.appendChild(nodo("path", { d, fill: element.backgroundColor }));
        }
      }
      for (const trazo of icono.trazos) {
        const [d, opacidad] = typeof trazo === "string" ? [trazo, 1] : trazo;
        dentro.appendChild(nodo("path", { d, opacity: opacidad === 1 ? undefined : opacidad }));
      }
      g.appendChild(dentro);
    }
    return g;
  }
  const hecho = trazosDe(element);
  if (!hecho) {
    return g;
  }
  const familia = getFontFamilyString({ fontFamily: hecho.familia });
  let recortes = 0;
  for (const t of hecho.trazos) {
    const opacidad = "opacidad" in t && t.opacidad ? t.opacidad : undefined;
    switch (t.t) {
      case "rect":
        g.appendChild(
          nodo("rect", {
            x: t.x,
            y: t.y,
            width: t.ancho,
            height: t.alto,
            rx: t.radio,
            fill: t.relleno ?? "none",
            stroke: t.borde,
            "stroke-width": t.borde ? t.grosor ?? 1 : undefined,
            opacity: opacidad,
          }),
        );
        break;
      case "linea":
        g.appendChild(
          nodo("polyline", {
            points: t.puntos.map(([x, y]) => `${x},${y}`).join(" "),
            fill: "none",
            stroke: t.color,
            "stroke-width": t.grosor,
            "stroke-linejoin": "round",
            "stroke-linecap": "round",
            "stroke-dasharray": t.discontinua ? `${t.grosor * 3} ${t.grosor * 3}` : undefined,
            opacity: opacidad,
          }),
        );
        break;
      case "circulo":
        g.appendChild(
          nodo("circle", {
            cx: t.x,
            cy: t.y,
            r: t.r,
            fill: t.relleno,
            stroke: t.borde,
            "stroke-width": t.borde ? t.grosor ?? 1 : undefined,
          }),
        );
        break;
      case "sector":
        g.appendChild(
          nodo("path", {
            d: sectorPath(t),
            fill: t.relleno,
            "fill-rule": "evenodd",
            stroke: t.borde,
            "stroke-width": t.borde ? 1.5 : undefined,
            "stroke-linejoin": "round",
          }),
        );
        break;
      case "texto": {
        const texto = nodo("text", {
          x: t.x,
          y: t.y,
          "font-family": familia,
          "font-size": `${t.tam}px`,
          "font-weight": t.negrita ? "bold" : undefined,
          "font-style": t.cursiva ? "italic" : undefined,
          fill: t.color,
          "text-anchor": t.alinear === "left" ? "start" : t.alinear === "right" ? "end" : "middle",
          "dominant-baseline": t.base === "middle" ? "central" : "alphabetic",
          style: "white-space: pre;",
          opacity: opacidad,
        });
        texto.textContent = t.texto;
        if (t.recorte) {
          const id = `pizarra-recorte-${element.id}-${recortes++}`;
          const clip = nodo("clipPath", { id });
          clip.appendChild(
            nodo("rect", {
              x: t.recorte.x,
              y: t.recorte.y,
              width: t.recorte.ancho,
              height: t.recorte.alto,
            }),
          );
          g.appendChild(clip);
          texto.setAttribute("clip-path", `url(#${id})`);
        }
        g.appendChild(texto);
        break;
      }
    }
  }
  return g;
};
