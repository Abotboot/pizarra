"use client";

import {
  convertToExcalidrawElements,
  exportToCanvas,
  FONT_FAMILY,
  getPizarraTrazoMuestra,
  PIZARRA_FONT_CATEGORY,
  PIZARRA_FONT_SIZES,
  setPizarraLapiz,
  type PizarraFontCategory,
  type PizarraTipoLapiz,
} from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useFormasPerfectas, type VistaPrevia } from "./formasPerfectas/useFormasPerfectas";
import { setPasarATexto, type ModoTexto } from "./pasarATexto/interruptor";

/**
 * El ESTUCHE de Dibujo de la barra nueva (components/BarraHerramientas.tsx):
 * sale a la derecha de la barra, a la altura del botón, mientras la
 * herramienta puesta sea el lápiz de Excalidraw (`freedraw`), la elija quien
 * la elija (esta barra, la de Excalidraw o la tecla P).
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

const LAPICES: readonly {
  tipo: PizarraTipoLapiz;
  nombre: string;
  colores: readonly string[];
  grosores: readonly number[];
  inicial: Omit<Ajustes, "propio">;
}[] = [
  {
    tipo: "boligrafo",
    nombre: "Bolígrafo",
    colores: ["#1d4ed8", "#1b1b1f", "#d42f2f", "#1f8a4c", "#6d3fd8", "#8a5a2b"],
    grosores: [2, 4, 6, 10],
    inicial: { color: "#1d4ed8", grosor: 4, opacidad: 100 },
  },
  {
    tipo: "rotulador",
    nombre: "Rotulador",
    colores: ["#1b1b1f", "#e03131", "#f76707", "#2f9e44", "#1971c2", "#7048e8"],
    grosores: [12, 24, 36, 48],
    inicial: { color: "#1b1b1f", grosor: 24, opacidad: 100 },
  },
  {
    tipo: "subrayador",
    nombre: "Subrayador",
    colores: ["#ffe14d", "#9bf06b", "#ff8fd8", "#ffb454", "#7fd6ff", "#c2a5ff"],
    grosores: [20, 36, 48, 64],
    inicial: { color: "#ffe14d", grosor: 36, opacidad: 50 },
  },
];

/** Tamaño de los puntos de los 4 grosores (px), de menor a mayor. */
const PUNTOS_GROSOR = [5, 8, 11, 15];
const CLAVE = "pizarra-lapices";
const HUECO = 8;
const MAX_USADOS = 8;
const COLOR = /^#[0-9a-f]{6}$/i;

/** La onda de la «Muestra»: un trazo de izquierda a derecha. */
const PUNTOS_MUESTRA: [number, number][] = [];
for (let x = 16; x <= 188; x += 3) PUNTOS_MUESTRA.push([x, 22 + 6 * Math.sin(x / 16)]);

const entre = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(valor)));

/**
 * Las letras de «A mi gusto», con los mismos grupos y el mismo orden (por
 * nombre) que el selector de fuentes del panel. «De Excalidraw» son las que ese
 * selector enseña de las suyas (las antiguas y la de servidor no salen).
 */
const NOMBRE_LETRA = Object.fromEntries(Object.entries(FONT_FAMILY).map(([nombre, id]) => [id, nombre])) as Record<
  number,
  string
>;
const porNombre = (a: number, b: number) => NOMBRE_LETRA[a].localeCompare(NOMBRE_LETRA[b], "es");
const GRUPOS_LETRA: { titulo: string; letras: number[] }[] = [
  {
    titulo: "De Excalidraw",
    letras: [FONT_FAMILY.Excalifont, FONT_FAMILY.Nunito, FONT_FAMILY["Lilita One"], FONT_FAMILY["Comic Shanns"]].sort(
      porNombre,
    ),
  },
  ...(
    [
      ["sans", "Sin remates"],
      ["serif", "Con remates"],
      ["display", "Llamativas"],
      ["hand", "A mano"],
      ["mono", "De código"],
    ] as [PizarraFontCategory, string][]
  ).map(([grupo, titulo]) => ({
    titulo,
    letras: Object.entries(PIZARRA_FONT_CATEGORY)
      .filter(([, g]) => g === grupo)
      .map(([id]) => Number(id))
      .sort(porNombre),
  })),
];
const LETRAS = new Set(GRUPOS_LETRA.flatMap((g) => g.letras));
const TAMANOS: readonly number[] = PIZARRA_FONT_SIZES;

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
    if (TAMANOS.includes(guardado.textoTamano)) estado.textoTamano = guardado.textoTamano;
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

type ConColor = { strokeColor: string; backgroundColor: string; updated: number; isDeleted: boolean };

/** Los colores de la pizarra, del último usado al primero. */
function coloresUsados(elementos: readonly ConColor[]) {
  const ultimo = new Map<string, number>();
  for (const e of elementos) {
    if (e.isDeleted) continue;
    for (const c of [e.strokeColor, e.backgroundColor]) {
      if (!COLOR.test(c)) continue; // fuera «transparent» y los de 3 cifras
      const clave = c.toLowerCase();
      ultimo.set(clave, Math.max(ultimo.get(clave) ?? 0, e.updated));
    }
  }
  return [...ultimo.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_USADOS)
    .map(([c]) => c);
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
 * Un interruptor del estuche: nombre, palanca y una línea de ayuda (maqueta B).
 * Lo que va DENTRO (`children`, p. ej. las opciones de «Pasar a texto») queda en
 * la misma tarjeta pero fuera de la parte que se pulsa: tocarlo no lo apaga.
 */
function Interruptor({
  nombre,
  ayuda,
  encendido,
  alCambiar,
  children,
}: {
  nombre: string;
  ayuda: string;
  encendido: boolean;
  alCambiar: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="pizarra-estuche__interruptor">
      <div
        className="pizarra-estuche__interruptor-cabeza"
        role="switch"
        aria-checked={encendido}
        tabIndex={0}
        onMouseDown={(e) => e.preventDefault()}
        onClick={alCambiar}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            alCambiar();
          }
        }}
      >
        <div className="pizarra-estuche__interruptor-fila">
          {nombre}
          <span className="pizarra-estuche__palanca" aria-hidden="true" />
        </div>
        <div className="pizarra-estuche__ayuda">{ayuda}</div>
      </div>
      {children}
    </div>
  );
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

/** Una casilla de número que deja escribir a medias y se ajusta al salir. */
function CampoNumero({
  valor,
  etiqueta,
  alCambiar,
}: {
  valor: number;
  etiqueta: string;
  alCambiar: (valor: number) => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <input
      type="number"
      className="pizarra-estuche__numero"
      min={1}
      max={100}
      aria-label={etiqueta}
      value={texto ?? String(valor)}
      onChange={(e) => {
        setTexto(e.target.value);
        const n = Number(e.target.value);
        if (e.target.value !== "" && Number.isFinite(n) && n >= 1 && n <= 100) alCambiar(Math.round(n));
      }}
      onBlur={() => setTexto(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}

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
  const [usados, setUsados] = useState<string[]>(() => coloresUsados(api.getSceneElements()));
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const anillo = useRef<HTMLDivElement>(null);
  const selector = useRef<HTMLInputElement>(null);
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
  // hasta el zoom de abajo (se sube lo que haga falta).
  // Se vuelve a colocar si cambia la ventana o su propio alto (un color propio
  // o los usados pueden añadirle una fila).
  useLayoutEffect(() => {
    const colocar = () => {
      const dibujo = barra.querySelector<HTMLElement>('[aria-label="Dibujo"]');
      if (!caja.current || !dibujo) return;
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      const d = dibujo.getBoundingClientRect();
      const pie = contenedor.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      const limite = (pie ? pie.getBoundingClientRect().top : c.bottom) - c.top - HUECO;
      const top = Math.round(Math.max(HUECO, Math.min(d.top - c.top, limite - caja.current.offsetHeight)));
      const left = Math.round(b.right - c.left + HUECO);
      setPos((antes) => (antes && antes.left === left && antes.top === top ? antes : { left, top }));
    };
    colocar();
    const observador = new ResizeObserver(colocar);
    observador.observe(contenedor);
    if (caja.current) observador.observe(caja.current);
    return () => observador.disconnect();
  }, [barra, contenedor]);

  // Los colores de la pizarra, cuando se termina un cambio (no a cada
  // movimiento mientras se dibuja).
  useEffect(
    () =>
      api.onChange((elementos, s: AppState) => {
        if (s.newElement) return;
        const nuevos = coloresUsados(elementos);
        setUsados((antes) => (antes.join() === nuevos.join() ? antes : nuevos));
      }),
    [api],
  );

  // Escape vuelve a Selección (en Excalidraw no hace nada con el lápiz).
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const objetivo = e.target as HTMLElement | null;
      if (objetivo?.closest("input, textarea, select, [contenteditable='true']")) return;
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

  const colores = ajustes.propio && !lapiz.colores.includes(ajustes.propio) ? [...lapiz.colores, ajustes.propio] : lapiz.colores;
  const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
  const muestra = getPizarraTrazoMuestra(tipo, Math.min(ajustes.grosor, 36), PUNTOS_MUESTRA);

  const botonColor = (c: string) => (
    <button
      key={c}
      type="button"
      className="pizarra-estuche__color"
      // El color va en una variable: en tema oscuro se invierte como en el
      // lienzo (CSS), pero el aro de «elegido» no.
      style={{ "--pizarra-color": c } as CSSProperties}
      title={c}
      aria-label={c}
      aria-pressed={c.toLowerCase() === ajustes.color.toLowerCase()}
      onMouseDown={sinFoco}
      onClick={() => cambiar({ color: c })}
    />
  );

  return (
    <>
      <div
        ref={caja}
        className="pizarra-estuche"
        data-lapiz={tipo}
        role="group"
        aria-label="Dibujo"
        data-pintando={pintando || undefined}
        style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
      >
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
                    <label className="pizarra-estuche__etiqueta" htmlFor="pizarra-texto-letra">
                      Letra
                    </label>
                    <select
                      id="pizarra-texto-letra"
                      className="pizarra-estuche__lista"
                      value={estado.textoLetra}
                      onChange={(e) => {
                        const textoLetra = Number(e.target.value);
                        setEstado((x) => ({ ...x, textoLetra }));
                        e.currentTarget.blur(); // que las teclas vuelvan a la pizarra
                      }}
                    >
                      {GRUPOS_LETRA.map((g) => (
                        <optgroup key={g.titulo} label={g.titulo}>
                          {g.letras.map((l) => (
                            <option key={l} value={l}>
                              {NOMBRE_LETRA[l]}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <label className="pizarra-estuche__etiqueta" htmlFor="pizarra-texto-tamano">
                      Tamaño
                    </label>
                    <select
                      id="pizarra-texto-tamano"
                      className="pizarra-estuche__lista"
                      value={estado.textoTamano}
                      onChange={(e) => {
                        const textoTamano = Number(e.target.value);
                        setEstado((x) => ({ ...x, textoTamano }));
                        e.currentTarget.blur();
                      }}
                    >
                      {TAMANOS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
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
        <div className="pizarra-estuche__colores">
          {colores.map(botonColor)}
          <button
            type="button"
            className="pizarra-estuche__color pizarra-estuche__color--mas"
            title="Otro color"
            aria-label="Otro color"
            onMouseDown={sinFoco}
            onClick={() => {
              if (!selector.current) return;
              selector.current.value = ajustes.color;
              selector.current.click();
            }}
          >
            +
          </button>
          <input
            ref={selector}
            type="color"
            className="pizarra-estuche__selector"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e: ChangeEvent<HTMLInputElement>) => cambiar({ color: e.target.value, propio: e.target.value })}
          />
        </div>
        <div className="pizarra-estuche__subtitulo">Usados en la pizarra</div>
        <div className="pizarra-estuche__colores">
          {usados.length ? (
            usados.map(botonColor)
          ) : (
            <span className="pizarra-estuche__vacio">Aparecerán aquí los que uses</span>
          )}
        </div>

        <div className="pizarra-estuche__titulo">Grosor</div>
        <div className="pizarra-estuche__grosores">
          {lapiz.grosores.map((g, i) => (
            <button
              key={g}
              type="button"
              className="pizarra-estuche__grosor"
              title={String(g)}
              aria-label={`Grosor ${g}`}
              aria-pressed={g === ajustes.grosor}
              onMouseDown={sinFoco}
              onClick={() => cambiar({ grosor: g })}
            >
              <i style={{ width: PUNTOS_GROSOR[i], height: PUNTOS_GROSOR[i], backgroundColor: ajustes.color }} />
            </button>
          ))}
        </div>
        <div className="pizarra-estuche__barra">
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            aria-label="Grosor"
            value={ajustes.grosor}
            onChange={(e) => cambiar({ grosor: entre(Number(e.target.value), 1, 100) })}
          />
          <CampoNumero valor={ajustes.grosor} etiqueta="Grosor exacto" alCambiar={(grosor) => cambiar({ grosor })} />
        </div>

        <div className="pizarra-estuche__titulo">Opacidad</div>
        <div className="pizarra-estuche__barra">
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            aria-label="Opacidad"
            value={ajustes.opacidad}
            onChange={(e) => cambiar({ opacidad: entre(Number(e.target.value), 1, 100) })}
          />
          <CampoNumero valor={ajustes.opacidad} etiqueta="Opacidad exacta" alCambiar={(opacidad) => cambiar({ opacidad })} />
        </div>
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
