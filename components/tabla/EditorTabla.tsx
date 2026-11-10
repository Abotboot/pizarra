"use client";

import {
  FONT_FAMILY,
  PIZARRA_LETRA_PIEZAS,
  PIZARRA_TABLA_INTERLINEADO,
  PIZARRA_TABLA_MAX,
  pizarraColorEstado,
  pizarraLetraDeFamilia,
  pizarraTablaAltosNecesarios,
  pizarraTablaDe,
  pizarraTablaOscuro,
  pizarraTablaRaya,
  pizarraTablaRelleno,
  pizarraCeldaConTrozos,
  pizarraTrozosDeCelda,
  type PizarraCelda,
  type PizarraTabla,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Editor } from "@tiptap/core";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import type { Marca } from "../comunes/Formato";
import { alCambiarDePagina } from "../paginas/eventos";
import { BarraEscribiendo, esDeLaBarraEscribiendo } from "./BarraEscribiendo";
import { cambiarTabla, medidasPx } from "./cambios";
import { getTablaEditando, setTablaEditando, suscribirTablaEditando } from "./editando";
import { docDeCelda, estiloDeTrozo, insertarLlano, trozosDeEditor } from "./rico";
import "./tabla.css";

/**
 * ESCRIBIR en una tabla (Plan 13): una rejilla HTML exactamente encima de la
 * tabla (sigue al zoom, al desplazamiento y al giro, como el reproductor de las
 * publicaciones), con sus casillas editables.
 *
 * - Tab / Mayús+Tab: la casilla siguiente / anterior (Tab en la última añade
 *   una fila). Enter: la de abajo (en la última, otra fila); Mayús+Enter, otra
 *   línea en la casilla. Las flechas arriba y abajo cambian de fila; izquierda
 *   y derecha, de columna al llegar al borde del texto.
 * - Pegar varias casillas de una hoja de cálculo (separadas por tabuladores)
 *   las reparte, añadiendo filas y columnas si hace falta.
 * - Los «+» del borde derecho y de abajo: otra columna y otra fila. Arrastrar la
 *   raya entre dos columnas cambia su ancho.
 * - Mientras se escribe, las filas crecen con el texto; al cerrar (Escape, un
 *   clic fuera, otra página), TODO se guarda en UN paso de deshacer y la tabla
 *   crece lo que haga falta.
 * - Las teclas y el copiar/pegar no llegan a la pizarra (casillas con
 *   `data-type="wysiwyg"`, como el editor de Excalidraw, y sin propagarse).
 * - FORMATO POR PALABRA (2026-11-10, punto 5 B): la casilla donde se escribe es
 *   un editor con formato (TipTap 3, como el texto de la pizarra: un solo
 *   párrafo, los saltos de línea son `hardBreak`). Ctrl+B / I / U y la barra de
 *   encima (`BarraEscribiendo`: Tamaño, Formato y Color del texto) ponen el
 *   formato a lo elegido, o a la casilla entera sin nada elegido. Las demás
 *   casillas se pintan con sus trozos (sin editor) y un clic lleva a la que se
 *   toca, con el cursor donde se tocó. Lo pegado entra siempre LLANO (o, con
 *   tabuladores, repartido por las casillas).
 */

type Local = { tabla: PizarraTabla; ancho: number; altos: number[] };

/** La letra de la tabla para el CSS del editor (la que dibuja la pizarra). */
const familiaCss = (letra: number) => {
  const nombre = Object.entries(FONT_FAMILY).find(([, id]) => id === letra)?.[0] ?? "Inter";
  return `"${nombre}", 'Segoe UI Emoji', sans-serif`;
};

// la misma cuenta que el dibujo (con la opacidad del relleno): al cerrar, no salta nada
const oscuro = pizarraTablaOscuro;

/**
 * Las rayas de una casilla en el editor, las mismas que dibuja la tabla
 * (`pizarraTablaRaya`): la de la derecha y la de abajo; la de arriba solo en la
 * primera fila y la de la izquierda solo en la primera columna.
 */
const rayasDeCasilla = (tabla: PizarraTabla, f: number, c: number, z: number): CSSProperties => {
  const css = (r: { color: string; grosor: number }) => `${r.grosor * z}px solid ${r.color}`;
  return {
    borderRight: css(pizarraTablaRaya(tabla, "v", f, c + 1)),
    borderBottom: css(pizarraTablaRaya(tabla, "h", f + 1, c)),
    ...(f === 0 ? { borderTop: css(pizarraTablaRaya(tabla, "h", 0, c)) } : {}),
    ...(c === 0 ? { borderLeft: css(pizarraTablaRaya(tabla, "v", f, 0)) } : {}),
  };
};

/** Las extensiones del editor de una casilla: el texto, B I U S, color y tamaño (nada de títulos, listas ni enlaces). */
const extensionesCasilla = () => [
  StarterKit.configure({
    blockquote: false,
    bulletList: false,
    orderedList: false,
    listItem: false,
    listKeymap: false,
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    link: false,
    dropcursor: false,
    gapcursor: false,
    trailingNode: false,
  }),
  TextStyle,
  Color,
  FontSize,
];

/** Dónde cae (en letras del texto de la casilla) un clic en `x, y`, o nada (al final) si no se sabe. */
const letraEnPunto = (el: HTMLElement, x: number, y: number): number | undefined => {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let nodo: Node | undefined;
  let desplazamiento = 0;
  const p = doc.caretPositionFromPoint?.(x, y);
  if (p) {
    nodo = p.offsetNode;
    desplazamiento = p.offset;
  } else {
    const r = doc.caretRangeFromPoint?.(x, y);
    if (r) {
      nodo = r.startContainer;
      desplazamiento = r.startOffset;
    }
  }
  if (!nodo || !el.contains(nodo)) return undefined;
  const rango = document.createRange();
  rango.selectNodeContents(el);
  rango.setEnd(nodo, desplazamiento);
  return rango.toString().length;
};

/** Lo que el editor de la casilla avisa a la rejilla (se pone al día en cada pintado). */
type AvisosCasilla = {
  tecla: (ev: KeyboardEvent, editor: Editor) => boolean;
  pegar: (ev: ClipboardEvent, editor: Editor) => void;
  cambio: (editor: Editor) => void;
  seleccion: () => void;
  listo: (editor: Editor | null) => void;
};

/**
 * La casilla donde se ESCRIBE: un editor con formato (TipTap) que nace con lo
 * que tiene la casilla y el cursor donde se pida, y se va al dejarla (lo
 * escrito ya está en la rejilla: se pasa en cada cambio).
 */
function CasillaEditable({
  celda,
  f,
  c,
  estilo,
  cursor,
  avisos,
}: {
  celda: PizarraCelda;
  f: number;
  c: number;
  estilo: CSSProperties;
  /** en qué letra empieza el cursor (sin decir: al final) */
  cursor?: number;
  avisos: AvisosCasilla;
}) {
  const hueco = useRef<HTMLDivElement>(null);
  const avisosRef = useRef(avisos);
  useLayoutEffect(() => {
    avisosRef.current = avisos;
  });
  // con lo que tenía al nacer: lo de después lo escribe él mismo
  const inicio = useRef({ celda, cursor });
  useLayoutEffect(() => {
    const el = hueco.current;
    if (!el) return;
    const editor: Editor = new Editor({
      element: el,
      extensions: extensionesCasilla(),
      content: docDeCelda(inicio.current.celda),
      editorProps: {
        attributes: {
          class: "pizarra-tabla-editor__texto",
          "data-celda": `${f}-${c}`,
          "data-type": "wysiwyg",
          role: "textbox",
          "aria-label": `Fila ${f + 1}, columna ${c + 1}`,
          spellcheck: "true",
        },
        handleKeyDown: (_vista, ev) => avisosRef.current.tecla(ev, editor),
        handlePaste: (_vista, ev) => {
          avisosRef.current.pegar(ev, editor);
          return true;
        },
        // soltar algo dentro (texto con formato de fuera, imágenes): nada
        handleDrop: () => true,
      },
      onUpdate: () => avisosRef.current.cambio(editor),
      onSelectionUpdate: () => avisosRef.current.seleccion(),
      onTransaction: () => avisosRef.current.seleccion(),
    });
    const fin = editor.state.doc.content.size - 1;
    const pedido = inicio.current.cursor;
    editor.commands.focus(pedido === undefined ? fin : Math.max(1, Math.min(fin, pedido + 1)), { scrollIntoView: false });
    avisosRef.current.listo(editor);
    return () => {
      avisosRef.current.listo(null);
      editor.destroy();
    };
  }, [f, c]);
  return <div ref={hueco} className="pizarra-tabla-editor__hueco" style={estilo} />;
}

export function EditorTabla({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const editando = useSyncExternalStore(suscribirTablaEditando, getTablaEditando, () => null);
  const [, setTic] = useState(0);
  // se recoloca con cada cambio de la pizarra (zoom, desplazamiento)
  useEffect(() => {
    if (!api || !editando) return;
    return api.onChange(() => setTic((t) => t + 1));
  }, [api, editando]);
  if (!api || !editando) return null;
  const pieza = api.getSceneElements().find((e) => e.id === editando.id);
  const tabla = pieza && !pieza.locked ? pizarraTablaDe(pieza) : null;
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!pieza || !tabla || !contenedor) {
    // ya no está (borrada, bloqueada, otra página): se cierra
    queueMicrotask(() => setTablaEditando(null));
    return null;
  }
  return createPortal(
    <Rejilla key={pieza.id} api={api} pieza={pieza} inicial={tabla} celda={editando} contenedor={contenedor} />,
    contenedor,
  );
}

function Rejilla({
  api,
  pieza,
  inicial,
  celda,
  contenedor,
}: {
  api: ExcalidrawImperativeAPI;
  pieza: ExcalidrawElement;
  inicial: PizarraTabla;
  celda: { fila: number; columna: number };
  contenedor: HTMLElement;
}) {
  // con la letra de la tabla (2026-09-29: antes, siempre Inter)
  const letra = pizarraLetraDeFamilia(inicial.letra ?? PIZARRA_LETRA_PIEZAS);
  const altosDe = (t: PizarraTabla, ancho: number, altosAntes: number[]) => {
    const necesarios = pizarraTablaAltosNecesarios(t, ancho, letra);
    return altosAntes.map((h, i) => Math.max(h, necesarios[i] ?? h));
  };
  const [local, setLocal] = useState<Local>(() => {
    const { filas } = medidasPx(inicial, pieza);
    return { tabla: inicial, ancho: pieza.width, altos: altosDe(inicial, pieza.width, filas) };
  });
  // lo último, al momento (varios cambios en la misma tecla: escribir y añadir
  // una fila); se pone al día en cada cambio, no al pintar
  const localRef = useRef(local);
  const caja = useRef<HTMLDivElement>(null);
  // la casilla donde se escribe y, al llegar con un clic, en qué letra empieza el cursor
  const [foco, setFoco] = useState<{ fila: number; columna: number; cursor?: number }>(celda);
  const cerrado = useRef(false);
  // el editor de la casilla donde se escribe, y una vuelta en cada cambio suyo (la barra de encima)
  const [editor, setEditor] = useState<Editor | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const [, setVuelta] = useState(0);
  const barra = useRef<HTMLDivElement>(null);
  // cómo estaba al abrir (la tabla de la pizarra cambia mientras: ver `pasarAlDibujo`)
  const alAbrir = useRef({ tabla: inicial, ancho: pieza.width, filas: medidasPx(inicial, pieza).filas });

  /**
   * AU-58 (auditoría 3): lo escrito pasa al DIBUJO mientras se escribe (al
   * salir de cada casilla, al parar de escribir y antes de cerrar la pestaña),
   * así se guarda solo como todo lo demás. Sin paso de deshacer propio: al
   * cerrar, UN paso desde como estaba al abrir, como siempre. Antes solo al
   * cerrar el editor, y al recargar con él abierto se perdía todo.
   */
  const reloj = useRef(0);
  const pasado = useRef("");
  const pasarAlDibujo = () => {
    window.clearTimeout(reloj.current);
    if (cerrado.current) return;
    const l = localRef.current;
    const firma = JSON.stringify([l.tabla, l.ancho, l.altos]);
    if (firma === pasado.current || firma === JSON.stringify([alAbrir.current.tabla, alAbrir.current.ancho, alAbrir.current.filas])) return;
    pasado.current = firma;
    cambiarTabla(
      api,
      pieza.id,
      () => ({ tabla: { ...l.tabla, filas: l.altos }, width: l.ancho, height: l.altos.reduce((a, b) => a + b, 0) }),
      { provisional: true },
    );
  };
  const pasarRef = useRef(pasarAlDibujo);
  useLayoutEffect(() => {
    pasarRef.current = pasarAlDibujo;
  });
  // al cambiar de casilla, ya
  useEffect(() => pasarRef.current(), [foco]);
  // antes de cerrar la pestaña (antes de que el guardado haga su último envío)
  useEffect(() => {
    const antes = () => pasarRef.current();
    window.addEventListener("beforeunload", antes);
    return () => {
      window.removeEventListener("beforeunload", antes);
      window.clearTimeout(reloj.current);
    };
  }, []);

  const { tabla } = local;
  const n = tabla.celdas.length;
  const m = tabla.columnas.length;
  const sumaCol = tabla.columnas.reduce((a, b) => a + b, 0) || 1;
  const anchos = tabla.columnas.map((p) => (p / sumaCol) * local.ancho);
  const xs = anchos.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w], [0]);
  const ys = local.altos.reduce<number[]>((a, h) => [...a, a[a.length - 1] + h], [0]);
  const alto = ys[ys.length - 1];

  /** Guardar lo escrito y cerrar (UN paso de deshacer). */
  const cerrar = () => {
    if (cerrado.current) return;
    window.clearTimeout(reloj.current);
    cerrado.current = true;
    const l = localRef.current;
    const a = alAbrir.current;
    const cambio = JSON.stringify([l.tabla, l.ancho, l.altos]) !== JSON.stringify([a.tabla, a.ancho, a.filas]);
    if (cambio) {
      cambiarTabla(api, pieza.id, () => ({
        tabla: { ...l.tabla, filas: l.altos },
        width: l.ancho,
        height: l.altos.reduce((a, b) => a + b, 0),
      }));
    }
    setTablaEditando(null);
    contenedor.focus({ preventScroll: true });
  };
  const cerrarRef = useRef(cerrar);
  useLayoutEffect(() => {
    cerrarRef.current = cerrar;
  });

  // Un clic fuera, otra página o que la tabla deje de estar: guardar y cerrar
  useEffect(() => {
    const fuera = (e: PointerEvent) => {
      // la barra de formato de encima (y lo que abre) no cuenta como fuera
      if (esDeLaBarraEscribiendo(e.target)) return;
      if (caja.current && !caja.current.contains(e.target as Node)) cerrarRef.current();
    };
    window.addEventListener("pointerdown", fuera, true);
    const dejar = alCambiarDePagina(() => cerrarRef.current());
    return () => {
      window.removeEventListener("pointerdown", fuera, true);
      dejar();
    };
  }, []);

  // (el foco y el cursor en la casilla pedida los pone su editor al nacer: `CasillaEditable`)

  const conTabla = (t: PizarraTabla, ancho = localRef.current.ancho, altosAntes?: number[]) => {
    const base = altosAntes ?? localRef.current.altos;
    const siguiente = { tabla: t, ancho, altos: altosDe(t, ancho, base) };
    localRef.current = siguiente;
    setLocal(siguiente);
    // al parar de escribir, al dibujo (AU-58)
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => pasarRef.current(), 700);
  };
  /** La casilla `f, c` pasa a ser `nueva` (lo escrito con su formato). */
  const escribirCelda = (f: number, c: number, nueva: PizarraCelda) => {
    const t = localRef.current.tabla;
    if (!t.celdas[f]?.[c] || JSON.stringify(t.celdas[f][c]) === JSON.stringify(nueva)) return;
    const celdas = t.celdas.map((fila, i) => (i === f ? fila.map((x, j) => (j === c ? nueva : x)) : fila));
    conTabla({ ...t, celdas });
  };
  /**
   * Cambiar la casilla donde se escribe ENTERA (la barra, sin palabras
   * elegidas): se cambia y el editor vuelve a cargar lo suyo, con el cursor
   * donde estaba.
   */
  const cambiarCeldaEntera = (cambio: (c: PizarraCelda) => PizarraCelda) => {
    const { fila, columna } = foco;
    const actual = localRef.current.tabla.celdas[fila]?.[columna];
    if (!actual) return;
    const nueva = cambio(actual);
    escribirCelda(fila, columna, nueva);
    const ed = editorRef.current;
    if (!ed) return;
    const { from, to } = ed.state.selection;
    ed.commands.setContent(docDeCelda(nueva), { emitUpdate: false });
    const fin = ed.state.doc.content.size - 1;
    ed.chain()
      .focus()
      .setTextSelection({ from: Math.min(from, fin), to: Math.min(to, fin) })
      .run();
  };
  /** Quitar una marca de la casilla entera sin tocar lo escrito (pasa a sus palabras). */
  const quitarMarcaDeCelda = (marca: Marca) => {
    const { fila, columna } = foco;
    const actual = localRef.current.tabla.celdas[fila]?.[columna];
    if (!actual?.[marca]) return;
    const sin = { ...actual };
    delete sin[marca];
    escribirCelda(fila, columna, sin);
  };
  const masFila = () => {
    const t = localRef.current.tabla;
    if (t.celdas.length >= PIZARRA_TABLA_MAX) return false;
    // la fila nueva, como la más baja (no como una que creció con su texto)
    const altoNuevo = localRef.current.altos.length ? Math.min(...localRef.current.altos) : t.tam * 2.4;
    conTabla(
      { ...t, celdas: [...t.celdas, t.columnas.map(() => ({ texto: "" }))], filas: [...t.filas, altoNuevo] },
      localRef.current.ancho,
      [...localRef.current.altos, altoNuevo],
    );
    return true;
  };
  const masColumna = () => {
    const t = localRef.current.tabla;
    if (t.columnas.length >= PIZARRA_TABLA_MAX) return false;
    const anchoNuevo = localRef.current.ancho / t.columnas.length;
    const suma = t.columnas.reduce((a, b) => a + b, 0) || 1;
    const px = t.columnas.map((p) => (p / suma) * localRef.current.ancho);
    conTabla(
      {
        ...t,
        columnas: [...px, anchoNuevo],
        celdas: t.celdas.map((fila, f) => [
          ...fila,
          { texto: f === 0 && t.estilo.cabecera ? `Columna ${t.columnas.length + 1}` : "" },
        ]),
        ...(t.datos ? { datos: { ...t.datos, tipos: [...t.datos.tipos, "texto" as const] } } : {}),
      },
      localRef.current.ancho + anchoNuevo,
    );
    return true;
  };
  const ir = (f: number, c: number) => setFoco({ fila: f, columna: c });

  /**
   * Las teclas de la casilla donde se escribe (las ve su editor antes que nadie:
   * `true` = son nuestras y el editor no hace nada más).
   */
  const alTeclear = (e: KeyboardEvent, ed: Editor, f: number, c: number): boolean => {
    if (e.isComposing) return false;
    const { from, empty } = ed.state.selection;
    const fin = ed.state.doc.content.size - 1;
    const hecho = (accion: () => void) => {
      e.preventDefault();
      accion();
      return true;
    };
    if (e.key === "Escape") return hecho(cerrar);
    if (e.key === "Tab") {
      return hecho(() => {
        if (e.shiftKey) {
          if (c > 0) ir(f, c - 1);
          else if (f > 0) ir(f - 1, m - 1);
        } else if (c < m - 1) ir(f, c + 1);
        else if (f < n - 1) ir(f + 1, 0);
        else if (masFila()) ir(f + 1, 0);
      });
    }
    // Mayús+Enter: otra línea en la casilla (lo hace el editor: un `hardBreak`)
    if (e.key === "Enter" && !e.shiftKey) {
      return hecho(() => {
        if (f < n - 1) ir(f + 1, c);
        else if (masFila()) ir(f + 1, c);
      });
    }
    if (e.key === "ArrowUp" && f > 0 && !e.shiftKey) return hecho(() => ir(f - 1, c));
    if (e.key === "ArrowDown" && f < n - 1 && !e.shiftKey) return hecho(() => ir(f + 1, c));
    if (e.key === "ArrowLeft" && empty && from <= 1 && c > 0 && !e.shiftKey) return hecho(() => ir(f, c - 1));
    if (e.key === "ArrowRight" && empty && from >= fin && c < m - 1 && !e.shiftKey) return hecho(() => ir(f, c + 1));
    return false;
  };

  /** Pegar en la casilla: con tabuladores, repartido por las casillas; si no, LLANO aquí. */
  const alPegar = (e: ClipboardEvent, ed: Editor, f: number, c: number) => {
    const texto = (e.clipboardData?.getData("text/plain") ?? "").replace(/\r/g, "");
    if (!texto.includes("\t")) {
      if (texto) insertarLlano(ed, texto);
      return;
    }
    const t = pegarVarias(f, c, texto);
    // la casilla donde se escribe también cambió: el editor, con lo suyo y el cursor al final
    ed.commands.setContent(docDeCelda(t.celdas[f][c]), { emitUpdate: false });
    ed.commands.focus("end");
  };

  /** Pegar varias casillas (de una hoja de cálculo): se reparten desde `f, c`. */
  const pegarVarias = (f: number, c: number, texto: string): PizarraTabla => {
    const filas = texto.replace(/\n$/, "").split("\n").map((l) => l.split("\t"));
    let t = localRef.current.tabla;
    let ancho = localRef.current.ancho;
    let altos = [...localRef.current.altos];
    const faltanFilas = Math.min(PIZARRA_TABLA_MAX, f + filas.length) - t.celdas.length;
    const faltanCols = Math.min(PIZARRA_TABLA_MAX, c + Math.max(...filas.map((x) => x.length))) - t.columnas.length;
    if (faltanCols > 0) {
      const w = ancho / t.columnas.length;
      const suma = t.columnas.reduce((a, b) => a + b, 0) || 1;
      t = {
        ...t,
        columnas: [...t.columnas.map((p) => (p / suma) * ancho), ...Array(faltanCols).fill(w)],
        // con cabecera, las nuevas se llaman como las del «+» (si no se pega encima)
        celdas: t.celdas.map((fila, i) => [
          ...fila,
          ...Array.from({ length: faltanCols }, (_, k) => ({
            texto: i === 0 && t.estilo.cabecera ? `Columna ${t.columnas.length + k + 1}` : "",
          })),
        ]),
        ...(t.datos ? { datos: { ...t.datos, tipos: [...t.datos.tipos, ...Array(faltanCols).fill("texto")] } } : {}),
      };
      ancho += w * faltanCols;
    }
    if (faltanFilas > 0) {
      const h = altos.length ? Math.min(...altos) : t.tam * 2.4;
      t = { ...t, celdas: [...t.celdas, ...Array.from({ length: faltanFilas }, () => t.columnas.map(() => ({ texto: "" })))] };
      altos = [...altos, ...Array(faltanFilas).fill(h)];
    }
    const celdas = t.celdas.map((fila, i) =>
      fila.map((x, j) => {
        const v = filas[i - f]?.[j - c];
        // lo pegado entra llano: sin las palabras con formato de antes
        return i >= f && j >= c && v !== undefined ? pizarraCeldaConTrozos(x, v ? [{ text: v }] : []) : x;
      }),
    );
    const nueva = { ...t, celdas, filas: altos };
    conTabla(nueva, ancho, altos);
    return nueva;
  };

  /** Arrastrar la raya entre la columna `c` y la siguiente. */
  const alArrastrarRaya = (e: ReactPointerEvent<HTMLDivElement>, c: number) => {
    e.preventDefault();
    e.stopPropagation();
    const s = api.getAppState();
    const inicioX = e.clientX;
    const inicioY = e.clientY;
    const t0 = localRef.current.tabla;
    const suma = t0.columnas.reduce((a, b) => a + b, 0) || 1;
    const px0 = t0.columnas.map((p) => (p / suma) * localRef.current.ancho);
    const cos = Math.cos(pieza.angle);
    const sin = Math.sin(pieza.angle);
    const minimo = t0.tam * 2;
    const mover = (ev: PointerEvent) => {
      // la distancia a lo largo de la tabla (girada), en px de la pizarra
      const d = ((ev.clientX - inicioX) * cos + (ev.clientY - inicioY) * sin) / s.zoom.value;
      const izquierda = Math.max(minimo, Math.min(px0[c] + px0[c + 1] - minimo, px0[c] + d));
      const px = [...px0];
      px[c + 1] = px0[c] + px0[c + 1] - izquierda;
      px[c] = izquierda;
      conTabla({ ...localRef.current.tabla, columnas: px });
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover, true);
      window.removeEventListener("pointerup", soltar, true);
    };
    window.addEventListener("pointermove", mover, true);
    window.addEventListener("pointerup", soltar, true);
  };

  // Dónde va: la caja de la tabla en la pantalla, girada como ella
  const s = api.getAppState();
  const z = s.zoom.value;
  const relleno = pizarraTablaRelleno(tabla.tam);
  const apagadas = new Set(tabla.datos?.apagadas ?? []);
  const estilo: CSSProperties = {
    left: (pieza.x + s.scrollX) * z,
    top: (pieza.y + s.scrollY) * z,
    width: local.ancho * z,
    height: alto * z,
    transform: pieza.angle ? `rotate(${pieza.angle}rad)` : undefined,
    // gira sobre el centro de la tabla, como en la pizarra
    transformOrigin: `${(pieza.width * z) / 2}px ${(pieza.height * z) / 2}px`,
    backgroundColor: pieza.backgroundColor === "transparent" ? "#ffffff" : pieza.backgroundColor,
    // las rayas las pone cada casilla (las suyas, 2026-09-29: bordes por casilla)
    borderWidth: 0,
    fontFamily: familiaCss(tabla.letra ?? PIZARRA_LETRA_PIEZAS),
    fontSize: tabla.tam * z,
    lineHeight: PIZARRA_TABLA_INTERLINEADO,
  };
  // la caja de la tabla en la pantalla (girada, la que la abarca): para la barra de formato
  const anchoPx = local.ancho * z;
  const altoPx = alto * z;
  const izq = estilo.left as number;
  const arr = estilo.top as number;
  const cx = izq + (pieza.width * z) / 2;
  const cy = arr + (pieza.height * z) / 2;
  const esquinas = [
    [izq, arr],
    [izq + anchoPx, arr],
    [izq, arr + altoPx],
    [izq + anchoPx, arr + altoPx],
  ].map(([px, py]) => {
    const cos = Math.cos(pieza.angle);
    const sin = Math.sin(pieza.angle);
    return [cx + (px - cx) * cos - (py - cy) * sin, cy + (px - cx) * sin + (py - cy) * cos];
  });
  const cajaPantalla = {
    centro: (Math.min(...esquinas.map((e) => e[0])) + Math.max(...esquinas.map((e) => e[0]))) / 2,
    arriba: Math.min(...esquinas.map((e) => e[1])),
    abajo: Math.max(...esquinas.map((e) => e[1])),
  };
  const celdaFoco = tabla.celdas[foco.fila]?.[foco.columna];

  return (
    <>
    <div
      ref={caja}
      className="pizarra-tabla-editor"
      style={estilo}
      onKeyDown={(e) => e.stopPropagation()}
      onKeyUp={(e) => e.stopPropagation()}
      onCopy={(e) => e.stopPropagation()}
      onCut={(e) => e.stopPropagation()}
      onPaste={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {tabla.celdas.map((fila, f) =>
        fila.map((x, c) => {
          const cabecera = tabla.estilo.cabecera && f === 0;
          // el relleno de la casilla tapa el de la cabecera (como en el dibujo)
          const fondo =
            x.relleno ??
            (cabecera
              ? tabla.estilo.colorCabecera
              : tabla.estilo.rayas && (f - (tabla.estilo.cabecera ? 1 : 0)) % 2 === 1
                ? "#f1f3f5"
                : undefined);
          const tipo = tabla.datos?.tipos[c] ?? "texto";
          // como el dibujo: un «estado» va SIEMPRE con el color de su estado
          const color =
            tipo === "estado" && !cabecera && x.texto
              ? pizarraColorEstado(x.texto)
              : x.color ?? (fondo && oscuro(fondo) ? "#ffffff" : pieza.strokeColor);
          const alinear = x.alinear ?? (tipo === "numero" && !cabecera ? "right" : "left");
          // el formato de la casilla entera (el de cada palabra va dentro) y su tamaño, si tiene
          const estiloTexto: CSSProperties = {
            color,
            fontWeight: x.negrita || cabecera ? "bold" : undefined,
            fontStyle: x.cursiva ? "italic" : undefined,
            textDecoration:
              [x.subrayado && "underline", x.tachado && "line-through"].filter(Boolean).join(" ") || undefined,
            textAlign: alinear,
            ...(x.tam ? { fontSize: x.tam * z } : {}),
          };
          return (
            <div
              key={`${f}-${c}`}
              className="pizarra-tabla-editor__celda"
              style={{
                left: xs[c] * z,
                top: ys[f] * z,
                width: anchos[c] * z,
                height: local.altos[f] * z,
                padding: relleno * z,
                backgroundColor: fondo,
                ...rayasDeCasilla(tabla, f, c, z),
                justifyContent: alinear === "right" ? "flex-end" : alinear === "center" ? "center" : "flex-start",
                opacity: !cabecera && apagadas.has(f) ? 0.3 : undefined,
              }}
            >
              {foco.fila === f && foco.columna === c ? (
                <CasillaEditable
                  key={`${f}-${c}`}
                  celda={x}
                  f={f}
                  c={c}
                  cursor={foco.cursor}
                  estilo={estiloTexto}
                  avisos={{
                    tecla: (ev, ed) => alTeclear(ev, ed, f, c),
                    pegar: (ev, ed) => alPegar(ev, ed, f, c),
                    cambio: (ed) => {
                      const actual = localRef.current.tabla.celdas[f]?.[c];
                      if (actual) escribirCelda(f, c, pizarraCeldaConTrozos(actual, trozosDeEditor(ed)));
                    },
                    seleccion: () => setVuelta((v) => v + 1),
                    listo: (ed) => {
                      editorRef.current = ed;
                      setEditor(ed);
                    },
                  }}
                />
              ) : (
                // las demás casillas, con sus trozos y sin editor: un clic lleva a
                // ella con el cursor donde se tocó
                <div
                  className="pizarra-tabla-editor__texto"
                  data-celda={`${f}-${c}`}
                  role="textbox"
                  aria-label={`Fila ${f + 1}, columna ${c + 1}`}
                  style={estiloTexto}
                  onMouseDown={(e: ReactMouseEvent<HTMLDivElement>) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    setFoco({ fila: f, columna: c, cursor: letraEnPunto(e.currentTarget, e.clientX, e.clientY) });
                  }}
                >
                  {pizarraTrozosDeCelda(x).map((t, i) => (
                    <span key={i} style={Object.keys(t).length > 1 ? estiloDeTrozo(t) : undefined}>
                      {t.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        }),
      )}
      {xs.slice(1, -1).map((x, c) => (
        <div
          key={`raya-${c}`}
          className="pizarra-tabla-editor__raya"
          style={{ left: x * z - 3, height: alto * z }}
          role="separator"
          aria-label={`Ancho de la columna ${c + 1}`}
          onPointerDown={(e) => alArrastrarRaya(e, c)}
        />
      ))}
      <button
        type="button"
        className="pizarra-tabla-editor__mas pizarra-tabla-editor__mas--columna"
        aria-label="Añadir una columna"
        title="Añadir una columna"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (masColumna()) ir(foco.fila, m);
        }}
      >
        +
      </button>
      <button
        type="button"
        className="pizarra-tabla-editor__mas pizarra-tabla-editor__mas--fila"
        aria-label="Añadir una fila"
        title="Añadir una fila"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (masFila()) ir(n, foco.columna);
        }}
      >
        +
      </button>
    </div>
    {/* la barra de formato mientras se escribe (2026-11-10, punto 5 B) */}
    {editor && !editor.isDestroyed && celdaFoco && (
      <BarraEscribiendo
        api={api}
        editor={editor}
        tabla={tabla}
        celda={celdaFoco}
        enCabecera={tabla.estilo.cabecera && foco.fila === 0}
        caja={cajaPantalla}
        contenedor={contenedor}
        barra={barra}
        alCeldaEntera={cambiarCeldaEntera}
        alQuitarMarcaDeCelda={quitarMarcaDeCelda}
      />
    )}
    </>
  );
}
