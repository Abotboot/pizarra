"use client";

import { Interruptor } from "./comunes/Interruptor";

import {
  convertToExcalidrawElements,
  exportToCanvas,
  FONT_FAMILY,
  getPizarraTrazoMuestra,
  setPizarraLapiz,
  type PizarraTipoLapiz,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import { Colores, useColoresUsados } from "./formas/Colores";
import { LETRAS } from "./formas/ListasTexto";
import { ListaLetra } from "./comunes/ListaDesplegable";
import { SelectorTamano } from "./formas/SelectorTamano";
import { BarraYCasilla } from "./formas/BarraForma";
import { useNombreAlPasar } from "./formas/NombreAlPasar";
import { useFormasPerfectas, type VistaPrevia } from "./formasPerfectas/useFormasPerfectas";
import { setPasarATexto, type ModoTexto } from "./pasarATexto/interruptor";
import { useSitioPanel } from "./panelesIzquierda";
import { LAPICES, PUNTOS_GROSOR } from "./lapices";
import { temaElegido } from "./temas/eleccion";
import { coloresLapiz } from "./temas/paletas";
import { estaEscribiendo } from "./comunes/escribiendo";

/**
 * El ESTUCHE de Dibujo de la barra nueva (components/BarraHerramientas.tsx):
 * sale a la derecha de la barra, a la altura del botón, mientras la
 * herramienta puesta sea el lápiz de Excalidraw (`freedraw`), la elija quien
 * la elija (esta barra o la tecla P).
 *
 * Aprobado por Alejandro el 2026-09-27 sobre una maqueta interactiva. Es la
 * idea de Canva (3 lápices, cada uno con su color, grosor y opacidad) con cinco
 * mejoras: todo a la vista sin ventanitas, el subrayador que no ensucia la
 * letra, Escape vuelve a Selección, el grosor de un trazo se puede cambiar
 * después (panel de siempre) y un clic deja un punto. Ver
 * `.claude/memory/referencia-canva.md`. Nada copiado: dibujos, colores y forma
 * son nuestros.
 *
 * Cómo llega a Excalidraw: `setPizarraLapiz` (de nuestra copia,
 * vendor/excalidraw/…/element/pizarraLapiz.ts) dice qué lápiz hay puesto; el
 * trazo que se empieza toma de él color, grosor y opacidad y guarda su tipo.
 * Así los colores de los lápices NO tocan los del panel (rectángulos, texto…).
 * Al cerrarse el estuche se quita el lápiz: sin estuche, todo es como siempre.
 *
 * Lo elegido se recuerda en ESTE navegador (localStorage), como la rueda.
 */

type Ajustes = { color: string; grosor: number; opacidad: number; propio: string | null };
type Estado = {
  elegido: PizarraTipoLapiz;
  lapices: Record<PizarraTipoLapiz, Ajustes>;
  /** El interruptor «Formas perfectas» (Plan 5), encendido de fábrica. */
  formas: boolean;
  /** El interruptor «Pasar a texto» (Plan 5, fase 2), apagado de fábrica. */
  texto: boolean;
  /** Cómo sale el texto: «Como lo escribo» (de fábrica) o «A mi gusto». */
  textoModo: ModoTexto;
  /** Con «A mi gusto»: la letra (número de `FONT_FAMILY`) y el tamaño. */
  textoLetra: number;
  textoTamano: number;
};

// Los 3 lápices (colores, grosores, de fábrica) y los puntos de los grosores:
// en components/lapices.ts, que comparte la barra de encima de un trazo.
const CLAVE = "pizarra-lapices";
const COLOR = /^#[0-9a-f]{6}$/i;

/** La onda de la «Muestra»: un trazo de izquierda a derecha. */
const PUNTOS_MUESTRA: [number, number][] = [];
for (let x = 16; x <= 188; x += 3) PUNTOS_MUESTRA.push([x, 22 + 6 * Math.sin(x / 16)]);

const entre = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(valor)));

// Las letras y tamaños de «A mi gusto» (los mismos del panel) y los colores
// (muestras, «+» y «Usados en la pizarra») viven en components/formas/: los
// comparte la barra de las formas (Plan 6).

function inicial(): Estado {
  const lapices = Object.fromEntries(
    LAPICES.map((l) => [l.tipo, { ...l.inicial, propio: null }]),
  ) as Record<PizarraTipoLapiz, Ajustes>;
  const estado: Estado = {
    elegido: "rotulador",
    lapices,
    formas: true,
    texto: false,
    textoModo: "escrito",
    textoLetra: FONT_FAMILY.Excalifont,
    textoTamano: 24,
  };
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (!guardado || typeof guardado !== "object") return estado;
    if (LAPICES.some((l) => l.tipo === guardado.elegido)) estado.elegido = guardado.elegido;
    if (typeof guardado.formas === "boolean") estado.formas = guardado.formas;
    if (typeof guardado.texto === "boolean") estado.texto = guardado.texto;
    if (guardado.textoModo === "escrito" || guardado.textoModo === "gusto") estado.textoModo = guardado.textoModo;
    if (LETRAS.has(guardado.textoLetra)) estado.textoLetra = guardado.textoLetra;
    // cualquiera de 1 a 999 (el «Tamaño» deja escribirlo), no solo los de la lista
    if (Number.isInteger(guardado.textoTamano) && guardado.textoTamano >= 1 && guardado.textoTamano <= 999)
      estado.textoTamano = guardado.textoTamano;
    for (const l of LAPICES) {
      const g = guardado.lapices?.[l.tipo];
      if (!g) continue;
      lapices[l.tipo] = {
        color: typeof g.color === "string" && COLOR.test(g.color) ? g.color : l.inicial.color,
        grosor: Number.isFinite(g.grosor) ? entre(g.grosor, 1, 100) : l.inicial.grosor,
        opacidad: Number.isFinite(g.opacidad) ? entre(g.opacidad, 1, 100) : l.inicial.opacidad,
        propio: typeof g.propio === "string" && COLOR.test(g.propio) ? g.propio : null,
      };
    }
  } catch {
    // sin almacenamiento o con algo roto: los de fábrica
  }
  return estado;
}

function IconoLapiz({ tipo, color }: { tipo: PizarraTipoLapiz; color: string }) {
  const comun = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.3,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const cuerpo = "var(--island-bg-color)";
  switch (tipo) {
    case "boligrafo":
      return (
        <svg {...comun}>
          <path d="M17.5 3.5l3 3L9 18l-3-3z" fill={cuerpo} />
          <path d="M6 15l3 3-4.6 1.6z" fill={color} />
          <path d="M15.6 5.4l3 3" />
        </svg>
      );
    case "rotulador":
      return (
        <svg {...comun}>
          <path d="M16 2.8l5.2 5.2-10 10-5.2-5.2z" fill={cuerpo} />
          <path d="M6 12.8l5.2 5.2-3.2 2a2 2 0 0 1-2.4-.3l-1.3-1.3a2 2 0 0 1-.3-2.4z" fill={color} />
        </svg>
      );
    case "subrayador":
      return (
        <svg {...comun}>
          <path d="M14.5 2.5l7 7-8 8-7-7z" fill={cuerpo} />
          <path d="M6.5 10.5l7 7-5 3.5-5.5-5.5z" fill={color} />
        </svg>
      );
  }
}


/**
 * «Saldría: hola» con la letra, el tamaño y el color con que saldrá el texto.
 * Lo dibuja Excalidraw en un lienzo (`exportToCanvas`, que antes carga la
 * letra), así se ve de verdad aunque esa letra aún no se haya usado en la
 * pizarra. En SVG no: para meter la letra en el SVG, Excalidraw la recorta con
 * un «worker» que en `npm run dev` no arranca, y salía un error rojo cada vez
 * que se abría el estuche (medido el 2026-09-27).
 */
function MuestraTexto({ letra, tamano, color, etiqueta }: { letra: number; tamano: number; color: string; etiqueta: string }) {
  const hueco = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let vigente = true;
    const [texto] = convertToExcalidrawElements([
      { type: "text", x: 0, y: 0, text: "hola", fontFamily: letra, fontSize: tamano, strokeColor: color },
    ]);
    const nitidez = Math.max(1, window.devicePixelRatio || 1);
    exportToCanvas({
      elements: [texto],
      appState: { exportBackground: false },
      files: null,
      exportPadding: 0,
      getDimensions: (ancho: number, alto: number) => ({
        width: Math.ceil(ancho * nitidez),
        height: Math.ceil(alto * nitidez),
        scale: nitidez,
      }),
    })
      .then((lienzo: HTMLCanvasElement) => {
        lienzo.style.width = `${lienzo.width / nitidez}px`;
        lienzo.style.height = `${lienzo.height / nitidez}px`;
        if (vigente) hueco.current?.replaceChildren(lienzo);
      })
      .catch(() => {
        // sin muestra: el texto saldrá igual
      });
    return () => {
      vigente = false;
    };
  }, [letra, tamano, color]);
  return (
    <div className="pizarra-estuche__salida">
      <span className="pizarra-estuche__salida-nombre">Saldría:</span>
      <span ref={hueco} className="pizarra-estuche__salida-texto" aria-label="hola" />
      <span className="pizarra-estuche__salida-tamano">{etiqueta}</span>
    </div>
  );
}

/** Hasta dónde crece la muestra: más grande no cabe en el estuche. */
const MUESTRA_MAXIMA = 30;

export function EstucheDibujo({
  api,
  contenedor,
  barra,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
}) {
  const [estado, setEstado] = useState<Estado>(inicial);
  const usados = useColoresUsados(api);
  // el nombre de cada color al pasar el ratón («Rojo», «Azul intenso»…)
  const nombres = useNombreAlPasar();
  const caja = useRef<HTMLDivElement>(null);
  const anillo = useRef<HTMLDivElement>(null);
  // mientras se pinta, el estuche se aparta (a prueba: Alejandro, Plan 5)
  const [pintando, setPintando] = useState(false);
  const vistaPrevia = useFormasPerfectas({
    api,
    contenedor,
    activo: estado.formas,
    alPintar: setPintando,
  });

  const tipo = estado.elegido;
  const ajustes = estado.lapices[tipo];
  const lapiz = LAPICES.find((l) => l.tipo === tipo)!;

  // Lo que dibuja Excalidraw y lo que se recuerda.
  useEffect(() => {
    setPizarraLapiz({ tipo, color: ajustes.color, grosor: ajustes.grosor, opacidad: ajustes.opacidad });
    // lo lee el recolector de `Pizarra.tsx` al cerrarse cada trazo (el
    // subrayador lo descarta él: nunca se lee)
    setPasarATexto({
      activo: estado.texto,
      modo: estado.textoModo,
      letra: estado.textoLetra,
      tamano: estado.textoTamano,
    });
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      // sin almacenamiento: dura lo que la pestaña
    }
  }, [estado, tipo, ajustes]);
  useEffect(() => () => setPizarraLapiz(null), []);

  // Dónde va: a la derecha de la barra, a la altura de Dibujo, sin bajar
  // del final (se sube lo que haga falta), como todos
  // (components/panelesIzquierda.ts); en el móvil, una hoja. Se vuelve a
  // colocar si cambia su propio alto (un color propio o los usados pueden
  // añadirle una fila).
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Dibujo", caja);

  // Escape vuelve a Selección (en Excalidraw no hace nada con el lápiz).
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // `instanceof`: una tecla lanzada sobre `document` no tiene `closest`
      const objetivo = e.target instanceof Element ? e.target : null;
      if (estaEscribiendo(objetivo)) return;
      const s = api.getAppState();
      if (s.activeTool.type !== "freedraw" || s.newElement) return;
      api.setActiveTool({ type: "selection" });
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [api]);

  // El círculo del tamaño del trazo que sigue al ratón por el lienzo.
  const grosorActual = useRef(ajustes.grosor);
  useEffect(() => {
    grosorActual.current = ajustes.grosor;
  }, [ajustes.grosor]);
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const a = anillo.current;
      if (!a) return;
      const sobreLienzo =
        e.target instanceof HTMLCanvasElement &&
        e.target.classList.contains("interactive") &&
        e.pointerType === "mouse" &&
        !document.body.classList.contains("pizarra-moviendo");
      if (!sobreLienzo) {
        a.style.display = "none";
        return;
      }
      const c = contenedor.getBoundingClientRect();
      const lado = Math.max(6, grosorActual.current * api.getAppState().zoom.value);
      a.style.display = "block";
      a.style.width = `${lado}px`;
      a.style.height = `${lado}px`;
      a.style.left = `${e.clientX - c.left}px`;
      a.style.top = `${e.clientY - c.top}px`;
    };
    const esconder = () => {
      if (anillo.current) anillo.current.style.display = "none";
    };
    contenedor.addEventListener("pointermove", mover);
    contenedor.addEventListener("pointerleave", esconder);
    return () => {
      contenedor.removeEventListener("pointermove", mover);
      contenedor.removeEventListener("pointerleave", esconder);
    };
  }, [api, contenedor]);

  const cambiar = (cambios: Partial<Ajustes>) =>
    setEstado((e) => ({ ...e, lapices: { ...e.lapices, [e.elegido]: { ...e.lapices[e.elegido], ...cambios } } }));

  // los del lápiz, del tema (2026-09-29). Un «Otro color…» ya no se añade como
  // 7.º: sale en «Ya usados» en cuanto se pinta con él, como en las demás paletas
  const colores = coloresLapiz(tipo, temaElegido());
  const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
  const muestra = getPizarraTrazoMuestra(tipo, Math.min(ajustes.grosor, 36), PUNTOS_MUESTRA);

  return (
    <>
      <div
        ref={caja}
        className="pizarra-estuche"
        data-lapiz={tipo}
        role="group"
        aria-label="Dibujo"
        data-pintando={pintando || undefined}
        data-hoja={hoja || undefined}
        style={estilo}
        {...nombres.props}
      >
        <div className="pizarra-panel__titulo">Dibujo</div>
        <div className="pizarra-estuche__titulo">Muestra</div>
        <svg className="pizarra-estuche__muestra" viewBox="0 0 204 44" aria-hidden="true">
          <rect width="204" height="44" fill="#fafafb" />
          <text x="52" y="27">
            texto de ejemplo
          </text>
          <path
            d={muestra}
            fill={ajustes.color}
            fillOpacity={ajustes.opacidad / 100}
            style={tipo === "subrayador" ? { mixBlendMode: "multiply" } : undefined}
          />
        </svg>

        <div className="pizarra-estuche__titulo">Lápiz</div>
        {LAPICES.map((l) => (
          <button
            key={l.tipo}
            type="button"
            className="pizarra-estuche__lapiz"
            aria-pressed={l.tipo === tipo}
            onMouseDown={sinFoco}
            onClick={() => setEstado((e) => ({ ...e, elegido: l.tipo }))}
          >
            <IconoLapiz tipo={l.tipo} color={estado.lapices[l.tipo].color} />
            <span>{l.nombre}</span>
          </button>
        ))}

        <Interruptor
          nombre="Formas perfectas"
          ayuda="Al acabar, mantén pulsado sin moverte"
          encendido={estado.formas}
          alCambiar={() => setEstado((e) => ({ ...e, formas: !e.formas }))}
        />
        {/* Solo con bolígrafo y rotulador: lo del subrayador no es escritura. */}
        {tipo !== "subrayador" && (
          <Interruptor
            nombre="Pasar a texto"
            ayuda="Escribe y espera un segundo"
            encendido={estado.texto}
            alCambiar={() => setEstado((e) => ({ ...e, texto: !e.texto }))}
          >
            {/* Cómo sale el texto: solo con el interruptor encendido (maqueta
                aprobada: opción A + «primero eliges cómo sale»). */}
            {estado.texto && (
              <>
                <div className="pizarra-estuche__segmento" role="group" aria-label="Cómo sale el texto">
                  {(
                    [
                      ["escrito", "Como lo escribo"],
                      ["gusto", "A mi gusto"],
                    ] as [ModoTexto, string][]
                  ).map(([modo, nombre]) => (
                    <button
                      key={modo}
                      type="button"
                      aria-pressed={estado.textoModo === modo}
                      onMouseDown={sinFoco}
                      onClick={() => setEstado((e) => ({ ...e, textoModo: modo }))}
                    >
                      {nombre}
                    </button>
                  ))}
                </div>
                {estado.textoModo === "gusto" && (
                  <>
                    {/* las mismas listas que la barra (2026-09-29, coherencia): la
                        propia de «Letra» y el «Tamaño» con doble clic para escribirlo */}
                    <div className="pizarra-estuche__etiqueta">Letra</div>
                    <ListaLetra
                      valor={estado.textoLetra}
                      enCaja
                      alCambiar={(textoLetra) => setEstado((x) => ({ ...x, textoLetra }))}
                    />
                    <div className="pizarra-estuche__etiqueta">Tamaño</div>
                    <SelectorTamano
                      valor={estado.textoTamano}
                      enCaja
                      alCambiar={(textoTamano) => setEstado((x) => ({ ...x, textoTamano }))}
                      alTerminar={() => {}}
                    />
                  </>
                )}
              </>
            )}
          </Interruptor>
        )}
        {tipo !== "subrayador" && estado.texto && (
          <MuestraTexto
            letra={estado.textoModo === "gusto" ? estado.textoLetra : FONT_FAMILY.Excalifont}
            tamano={estado.textoModo === "gusto" ? Math.min(estado.textoTamano, MUESTRA_MAXIMA) : 24}
            color={ajustes.color}
            etiqueta={estado.textoModo === "gusto" ? String(estado.textoTamano) : "tu tamaño"}
          />
        )}

        <div className="pizarra-estuche__titulo">Color</div>
        <Colores
          colores={colores}
          elegido={ajustes.color}
          alElegir={(color) => cambiar({ color })}
          // Plan 26: una lista de colores fijos por lápiz (bolígrafo, rotulador, subrayador)
          lista={tipo}
          usados={usados}
        />

        <div className="pizarra-estuche__titulo">Grosor</div>
        <div className="pizarra-estuche__grosores">
          {lapiz.grosores.map((g, i) => (
            <button
              key={g}
              type="button"
              className="pizarra-estuche__grosor"
              aria-label={`Grosor ${g}`}
              data-nombre={`Grosor ${g}`}
              aria-pressed={g === ajustes.grosor}
              onMouseDown={sinFoco}
              onClick={() => cambiar({ grosor: g })}
            >
              <i style={{ width: PUNTOS_GROSOR[i], height: PUNTOS_GROSOR[i], backgroundColor: ajustes.color }} />
            </button>
          ))}
        </div>
        {/* LA barra y casilla de toda la Pizarra (formas/BarraForma.tsx): se ve en
            directo al arrastrar; la casilla, con Enter o al salir (Escape la deja) */}
        <BarraYCasilla
          valor={ajustes.grosor}
          min={1}
          max={100}
          etiqueta="Grosor"
          alPrevisualizar={(grosor) => cambiar({ grosor })}
          alCambiar={(grosor) => cambiar({ grosor })}
        />

        <div className="pizarra-estuche__titulo">Opacidad</div>
        {/* de 10 a 100 en toda la Pizarra (2026-09-29): con menos no se vería */}
        <BarraYCasilla
          valor={ajustes.opacidad}
          min={10}
          max={100}
          etiqueta="Opacidad"
          alPrevisualizar={(opacidad) => cambiar({ opacidad })}
          alCambiar={(opacidad) => cambiar({ opacidad })}
        />
        {nombres.etiqueta}
      </div>
      <div ref={anillo} className="pizarra-estuche__anillo" aria-hidden="true" />
      {vistaPrevia && <VistaPreviaForma api={api} vistaPrevia={vistaPrevia} />}
    </>
  );
}

/**
 * La forma limpia que quedará si sueltas ahora, encima del garabato: las mismas
 * piezas pintadas por Excalidraw (`exportToSvg`), semitransparentes. Colocada
 * con el desplazamiento y el zoom del tablero.
 */
function VistaPreviaForma({ api, vistaPrevia }: { api: ExcalidrawImperativeAPI; vistaPrevia: VistaPrevia }) {
  const hueco = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const svg = vistaPrevia.svg;
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    hueco.current?.replaceChildren(svg);
  }, [vistaPrevia]);
  const { scrollX, scrollY, zoom } = api.getAppState();
  const [x1, y1, x2, y2] = vistaPrevia.caja;
  return (
    <div
      ref={hueco}
      className="pizarra-forma-previa"
      aria-hidden="true"
      style={{
        left: (x1 + scrollX) * zoom.value,
        top: (y1 + scrollY) * zoom.value,
        width: (x2 - x1) * zoom.value,
        height: (y2 - y1) * zoom.value,
      }}
    />
  );
}
