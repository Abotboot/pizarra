"use client";

import { Editor, type JSONContent } from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { APUNTES_MAX_CARACTERES, type DocApuntes } from "@/lib/apuntes";
import { TEXTOS } from "../formas/BarraForma";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Colores, useColoresUsados } from "../formas/Colores";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { useEncajarAbiertos } from "../comunes/encajar";

/**
 * El editor de los «Apuntes» (Plan 10) y su barra de formato FIJA ARRIBA
 * (opción A de la maqueta): encabezados, negrita, cursiva, subrayado, tachado,
 * color, listas con punto y numeradas, y lista de tareas (la casilla marcada
 * tacha la tarea). Hasta 5.000 caracteres.
 *
 * TipTap 3 (el mismo que el texto de la pizarra), sin React: `new Editor`
 * sobre un `div`, como `vendor/…/element/richTextEditor.ts`. Los atajos de
 * siempre funcionan solos (Ctrl+B/I/U, «- », «1. », «[] » al empezar la línea).
 */

/** Los de «Color del texto» de la barra de las formas, sin el blanco (no se vería). */
const COLORES = TEXTOS.filter((c) => c !== "#ffffff");

const ENCABEZADOS = [
  { nivel: 0, texto: "Texto" },
  { nivel: 1, texto: "Título" },
  { nivel: 2, texto: "Subtítulo" },
] as const;

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

export function EditorApuntes({
  api,
  inicial,
  alCambiar,
  alContar,
}: {
  /** la pizarra: de ella salen los «Recientes» de la paleta de color (Plan 27) */
  api: ExcalidrawImperativeAPI;
  /** con qué abre (se lee al crearse: lo último, también al volver del tamaño móvil) */
  inicial: () => DocApuntes | null;
  alCambiar: (doc: DocApuntes) => void;
  alContar: (caracteres: number) => void;
}) {
  const hueco = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [, setVuelta] = useState(0);
  const [abierta, setAbierta] = useState<"encabezado" | "color" | null>(null);
  // «Recientes»: solo se recorre la pizarra mientras la paleta se ve (AU-31)
  const usados = useColoresUsados(api, abierta === "color");
  const nombres = useNombreAlPasar();
  const barra = useRef<HTMLDivElement>(null);
  // AU-10 (auditoría 3): la lista cabe dentro del panel (la de color se salía
  // 38 px por la derecha y el panel la recortaba): la pieza común
  useEncajarAbiertos(barra);
  // y se cierra como todas: con Escape (que no sigue) o con un clic fuera
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => {
      const lista = barra.current?.querySelector(".pizarra-apuntes__lista");
      const boton = barra.current?.querySelector('[aria-expanded="true"]');
      if (!lista?.contains(e.target as Node) && !boton?.contains(e.target as Node)) setAbierta(null);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setAbierta(null);
    };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [abierta]);
  // las funciones de fuera, al día sin volver a crear el editor
  const avisos = useRef({ alCambiar, alContar });
  useEffect(() => {
    avisos.current = { alCambiar, alContar };
  });

  useEffect(() => {
    if (!hueco.current) return;
    const nuevo = new Editor({
      element: hueco.current,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2] },
          blockquote: false,
          code: false,
          codeBlock: false,
          horizontalRule: false,
          link: false,
        }),
        TaskList,
        TaskItem.configure({ nested: false }),
        TextStyle,
        Color,
        CharacterCount.configure({ limit: APUNTES_MAX_CARACTERES }),
        Placeholder.configure({ placeholder: "Apunta aquí lo que necesites para esta pizarra" }),
      ],
      content: (inicial() as JSONContent | null) ?? "",
      editorProps: { attributes: { class: "pizarra-apuntes__texto", spellcheck: "true" } },
    });
    const contar = () => avisos.current.alContar(nuevo.storage.characterCount.characters());
    contar();
    nuevo.on("update", () => {
      avisos.current.alCambiar(nuevo.getJSON() as DocApuntes);
      contar();
    });
    // los botones marcados (negrita puesta, lista…) siguen al cursor
    nuevo.on("transaction", () => setVuelta((v) => v + 1));
    setEditor(nuevo);
    return () => {
      nuevo.destroy();
      setEditor(null);
    };
    // el contenido inicial solo cuenta al crearlo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nivel = editor?.isActive("heading", { level: 1 }) ? 1 : editor?.isActive("heading", { level: 2 }) ? 2 : 0;
  const colorActual = (editor?.getAttributes("textStyle").color as string | undefined) ?? null;

  const boton = (
    nombre: string,
    activo: boolean,
    alPulsar: () => void,
    icono: ReactNode,
    extra?: { expandido?: boolean },
  ) => (
    <button
      type="button"
      className="pizarra-apuntes__boton"
      aria-label={nombre}
      data-nombre={nombre}
      aria-pressed={activo}
      aria-expanded={extra?.expandido}
      disabled={!editor}
      onMouseDown={sinFoco}
      onClick={alPulsar}
    >
      {icono}
    </button>
  );

  const cadena = () => editor!.chain().focus();

  return (
    <>
      <div ref={barra} className="pizarra-apuntes__barra" role="toolbar" aria-label="Formato" {...nombres.props}>
        <div className="pizarra-apuntes__grupo">
          {boton(
            "Encabezado",
            nivel > 0,
            () => setAbierta((a) => (a === "encabezado" ? null : "encabezado")),
            <span className="pizarra-apuntes__letras">
              {ENCABEZADOS[nivel].texto}
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 4l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </span>,
            { expandido: abierta === "encabezado" },
          )}
          {abierta === "encabezado" && (
            <div className="pizarra-apuntes__lista" role="menu">
              {ENCABEZADOS.map((e) => (
                <button
                  key={e.nivel}
                  type="button"
                  role="menuitemradio"
                  aria-checked={nivel === e.nivel}
                  className={`pizarra-apuntes__opcion pizarra-apuntes__opcion--h${e.nivel}`}
                  onMouseDown={sinFoco}
                  onClick={() => {
                    if (e.nivel === 0) cadena().setParagraph().run();
                    else cadena().setHeading({ level: e.nivel }).run();
                    setAbierta(null);
                  }}
                >
                  {e.texto}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="pizarra-apuntes__raya" />
        {boton("Negrita (Ctrl+B)", !!editor?.isActive("bold"), () => cadena().toggleBold().run(), <b>B</b>)}
        {boton("Cursiva (Ctrl+I)", !!editor?.isActive("italic"), () => cadena().toggleItalic().run(), <i>I</i>)}
        {boton(
          "Subrayado (Ctrl+U)",
          !!editor?.isActive("underline"),
          () => cadena().toggleUnderline().run(),
          <u>U</u>,
        )}
        {boton("Tachado", !!editor?.isActive("strike"), () => cadena().toggleStrike().run(), <s>S</s>)}
        <div className="pizarra-apuntes__grupo">
          {boton(
            "Color del texto",
            !!colorActual,
            () => setAbierta((a) => (a === "color" ? null : "color")),
            <span className="pizarra-apuntes__color">
              A<i style={{ backgroundColor: colorActual ?? "var(--icon-fill-color)" }} />
            </span>,
            { expandido: abierta === "color" },
          )}
          {abierta === "color" && (
            <div className="pizarra-apuntes__lista pizarra-apuntes__lista--colores">
              <Colores
                colores={COLORES}
                elegido={colorActual ?? "transparent"}
                lista="comun"
                usados={usados}
                sinColor="Color de siempre"
                alElegir={(color) => {
                  if (color === "transparent") cadena().unsetColor().run();
                  else cadena().setColor(color).run();
                  setAbierta(null);
                }}
              />
            </div>
          )}
        </div>
        <span className="pizarra-apuntes__raya" />
        {boton(
          "Lista con puntos",
          !!editor?.isActive("bulletList"),
          () => cadena().toggleBulletList().run(),
          <IconoLista />,
        )}
        {boton(
          "Lista numerada",
          !!editor?.isActive("orderedList"),
          () => cadena().toggleOrderedList().run(),
          <IconoNumerada />,
        )}
        {boton(
          "Lista de tareas",
          !!editor?.isActive("taskList"),
          () => cadena().toggleTaskList().run(),
          <IconoTareas />,
        )}
        {nombres.etiqueta}
      </div>
      <div
        ref={hueco}
        className="pizarra-apuntes__hoja"
        onPointerDown={() => setAbierta(null)}
      />
    </>
  );
}

const TRAZO = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function IconoLista() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...TRAZO}>
      <circle cx="5" cy="7" r="1" fill="currentColor" />
      <circle cx="5" cy="12" r="1" fill="currentColor" />
      <circle cx="5" cy="17" r="1" fill="currentColor" />
      <path d="M9.5 7H20M9.5 12H20M9.5 17H20" />
    </svg>
  );
}

function IconoNumerada() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...TRAZO}>
      <path d="M4 5.5l1.5-1v5M4 9.5h3M4 14.5c0-1 .8-1.5 1.6-1.5s1.4.6 1.4 1.3c0 1.2-3 2-3 3.7h3" />
      <path d="M10.5 7H20M10.5 12H20M10.5 17H20" />
    </svg>
  );
}

function IconoTareas() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...TRAZO}>
      <rect x="3.5" y="4.5" width="5" height="5" rx="1" />
      <path d="M4.8 7l1.2 1.2 1.6-2" />
      <rect x="3.5" y="14.5" width="5" height="5" rx="1" />
      <path d="M11.5 7H20M11.5 17H20" />
    </svg>
  );
}
