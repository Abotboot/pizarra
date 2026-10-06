"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconCopy, IconDots, IconPencil, IconTrash, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  camposDe,
  ESTILO_FABRICA_PIZARRA,
  ESTILOS_FABRICA,
  estiloDesdePizarra,
  estiloPropio,
  type CamposEstilo,
  type EstiloPizarra,
} from "@/lib/estilos/modelo";
import { LETRAS } from "@/lib/mcp/esquemas";
import { useColoresUsados } from "../formas/Colores";
import type { CambiarTodas } from "../paginas/usePaginas";
import { aplicarEstilo } from "./aplicarTema";
import { EditorEstilo } from "./EditorEstilo";
import { estiloElegido, suscribirTema } from "./eleccion";
import "./temas.css";

/**
 * «Estilo» (Plan 20; antes «Tema de colores», Plan 13), en el menú ☰: «De la
 * Pizarra» (Pizarra, Nico y los 7 temas), «Tuyos» (los del cliente, en la base
 * de datos: app/api/estilos) y los botones «Crear el tuyo» y «Guardar el estilo
 * de esta pizarra» (el editor 3 A, EditorEstilo.tsx). Elegir uno cambia los
 * colores de TODO el tablero, en todas las páginas, y sus letras si el estilo
 * trae (aplicarTema.ts `aplicarEstilo`): en la página que se ve, Ctrl+Z lo
 * quita; el aviso «Estilo aplicado · Deshacer», de todas. Lo nuevo sale con él.
 *
 * Los de fábrica son intocables: su «⋯» solo tiene «Duplicar» (la copia es
 * tuya). Los tuyos: «Cambiar…», «Duplicar» y «Eliminar» (con los iconos y el
 * rojo de los «⋯» de las barras: comunes/menuMas.tsx).
 *
 * Un panel propio (el menú de Excalidraw se cierra al elegir): arriba a la
 * izquierda, debajo del ☰. Se cierra con su X, Escape o un clic fuera.
 */

let abierto = false;
const oyentes = new Set<() => void>();
export const abrirTemas = (valor: boolean) => {
  abierto = valor;
  oyentes.forEach((o) => o());
};
const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => {
    oyentes.delete(o);
  };
};

const nombreDeLetra = (n: number) => Object.entries(LETRAS).find(([, v]) => v === n)?.[0] ?? null;

function Muestra({ estilo }: { estilo: EstiloPizarra }) {
  const t = estilo.tema;
  return (
    <span className="pizarra-temas__muestra" style={{ backgroundColor: t.fondo, borderColor: t.grisClaro }}>
      <i style={{ backgroundColor: t.tinta }} />
      {t.fuertes.map((c, i) => (
        <i key={i} style={{ backgroundColor: c }} />
      ))}
      <b style={{ backgroundColor: t.claros[0] }} />
      <b style={{ backgroundColor: t.claros[4] }} />
      <b style={{ backgroundColor: t.claros[2] }} />
    </span>
  );
}

type Editor = { titulo: string; inicial: CamposEstilo; id?: string };

type Cambiar = CambiarTodas;

export function PanelTemas({ api, cambiarTodas }: { api: ExcalidrawImperativeAPI | null; cambiarTodas: Cambiar }) {
  const visible = useSyncExternalStore(suscribir, () => abierto, () => false);
  // cada vez que se abre, de cero (la lista, sin el editor ni los menús de la vez anterior)
  return visible && api ? <Abierto api={api} cambiarTodas={cambiarTodas} /> : null;
}

function Abierto({ api, cambiarTodas }: { api: ExcalidrawImperativeAPI; cambiarTodas: Cambiar }) {
  const actual = useSyncExternalStore(suscribirTema, estiloElegido, () => ESTILO_FABRICA_PIZARRA);
  const caja = useRef<HTMLDivElement>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [tuyos, setTuyos] = useState<EstiloPizarra[] | null>(null);
  const [sinTuyos, setSinTuyos] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<EstiloPizarra | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Plan 27: los «Recientes» de las paletas del editor (solo se mira la pizarra con el editor abierto)
  const usados = useColoresUsados(api, editor !== null);

  // los tuyos, de la base de datos (al abrir y cada vez que cambian: `recargar`)
  const [vuelta, setVuelta] = useState(0);
  const cargarTuyos = useCallback(() => setVuelta((v) => v + 1), []);
  useEffect(() => {
    let vivo = true;
    fetch("/api/estilos", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const { estilos } = (await r.json()) as { estilos: EstiloPizarra[] };
        if (vivo) {
          setTuyos(estilos);
          setSinTuyos(false);
        }
      })
      .catch(() => {
        if (vivo) {
          setTuyos([]);
          setSinTuyos(true);
        }
      });
    return () => {
      vivo = false;
    };
  }, [vuelta]);

  // Escape cierra lo de más arriba primero (comunes/escape.ts): la pregunta de
  // borrar, el menú «⋯», el editor y, si no queda nada, el panel
  const capas = useRef({ borrando, menu, editor });
  useEffect(() => {
    capas.current = { borrando, menu, editor };
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const { borrando: b, menu: m, editor: ed } = capas.current;
      if (b) setBorrando(null);
      else if (m) setMenu(null);
      else if (ed) {
        setEditor(null);
        setError(null);
      } else abrirTemas(false);
    };
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) abrirTemas(false);
    };
    document.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", fuera, true);
    return () => {
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", fuera, true);
    };
  }, []);

  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;

  const aplicar = async (nuevo: EstiloPizarra) => {
    if (trabajando) return;
    setTrabajando(true);
    try {
      // lo mismo que hace el MCP: components/temas/aplicarTema.ts
      await aplicarEstilo(api, cambiarTodas, nuevo);
    } catch {
      setError(`No se pudo poner «${nuevo.nombre}»: inténtalo otra vez.`);
    } finally {
      setTrabajando(false);
    }
  };

  const guardar = async (c: CamposEstilo) => {
    const local = estiloPropio(c);
    if (!local || trabajando) return;
    setTrabajando(true);
    setError(null);
    let guardado: EstiloPizarra | null = null;
    try {
      const r = await fetch(editor?.id ? `/api/estilos/${editor.id}` : "/api/estilos", {
        method: editor?.id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estilo: local }),
      });
      if (r.ok) guardado = ((await r.json()) as { estilo: EstiloPizarra }).estilo;
    } catch {
      // sin conexión: se aplica igual, sin guardarlo
    }
    setTrabajando(false);
    await aplicar(guardado ?? local);
    if (!guardado) {
      setError("No se pudo guardar en «Tuyos»: se ha aplicado solo a esta pizarra.");
      return;
    }
    setEditor(null);
    void cargarTuyos();
  };

  const borrar = async (e: EstiloPizarra) => {
    setBorrando(null);
    try {
      const r = await fetch(`/api/estilos/${e.id}`, { method: "DELETE" });
      if (!r.ok) throw new Error(String(r.status));
    } catch {
      setError(`No se pudo eliminar «${e.nombre}».`);
    }
    void cargarTuyos();
  };

  const desdeEstaPizarra = () =>
    setEditor({
      titulo: "Guardar el estilo de esta pizarra",
      inicial: estiloDesdePizarra(api.getSceneElements(), api.getAppState().viewBackgroundColor, actual, nombreDeLetra),
    });

  const fila = (e: EstiloPizarra, propio: boolean) => (
    <div key={e.id} className="pizarra-temas__celda">
      <button
        type="button"
        className="pizarra-temas__tema"
        aria-pressed={actual.id === e.id && !!actual.propio === propio}
        disabled={trabajando}
        onClick={() => void aplicar(e)}
      >
        <Muestra estilo={e} />
        <span style={e.letras ? { fontFamily: `"${e.letras.titulo}"` } : undefined}>{e.nombre}</span>
      </button>
      <button
        type="button"
        className="pizarra-boton-icono pizarra-temas__mas"
        aria-label={`Más de «${e.nombre}»`}
        aria-expanded={menu === e.id}
        onClick={() => setMenu(menu === e.id ? null : e.id)}
      >
        <IconDots />
      </button>
      {menu === e.id && (
        <div className="pizarra-temas__menu pizarra-barra-forma__menu" role="menu">
          {propio && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(null);
                setEditor({ titulo: `Cambiar «${e.nombre}»`, inicial: camposDe(e), id: e.id });
              }}
            >
              <IconPencil />
              <span>Cambiar…</span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null);
              setEditor({ titulo: `Duplicar «${e.nombre}»`, inicial: camposDe(e, `${e.nombre} (copia)`.slice(0, 120)) });
            }}
          >
            <IconCopy />
            <span>Duplicar</span>
          </button>
          {propio && (
            <button
              type="button"
              role="menuitem"
              className="pizarra-menu__peligro"
              onClick={() => {
                setMenu(null);
                setBorrando(e);
              }}
            >
              <IconTrash />
              <span>Eliminar</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return createPortal(
    <div
      ref={caja}
      className={`pizarra-temas${editor ? " pizarra-temas--editor" : ""}`}
      role="dialog"
      aria-label="Estilo"
      aria-busy={trabajando || undefined}
    >
      <div className="pizarra-temas__cabecera">
        <span className="pizarra-panel__titulo">Estilo</span>
        <button type="button" className="pizarra-boton-icono" aria-label="Cerrar" onClick={() => abrirTemas(false)}>
          <IconX />
        </button>
      </div>
      {editor ? (
        <EditorEstilo
          key={editor.titulo}
          titulo={editor.titulo}
          inicial={editor.inicial}
          trabajando={trabajando}
          error={error}
          usados={usados}
          alCancelar={() => {
            setEditor(null);
            setError(null);
          }}
          alGuardar={(c) => void guardar(c)}
        />
      ) : (
        <>
          <span className="pizarra-temas__seccion">De la Pizarra</span>
          <div className="pizarra-temas__lista">{ESTILOS_FABRICA.map((e) => fila(e, false))}</div>
          <span className="pizarra-temas__seccion">Tuyos</span>
          {tuyos?.length ? (
            <div className="pizarra-temas__lista">{tuyos.map((e) => fila(e, true))}</div>
          ) : (
            <div className="pizarra-datos__nota">
              {sinTuyos ? "No se pudieron cargar tus estilos." : tuyos ? "Aún no tienes: crea uno o duplica uno de arriba." : "Cargando…"}
            </div>
          )}
          {borrando && (
            <div className="pizarra-temas__confirmar" role="alertdialog">
              <span>¿Eliminar «{borrando.nombre}»? Las pizarras que lo usan no cambian.</span>
              <div className="pizarra-temas__acciones">
                <button type="button" className="pizarra-boton" onClick={() => setBorrando(null)}>
                  Cancelar
                </button>
                <button type="button" className="pizarra-boton pizarra-menu__peligro" onClick={() => void borrar(borrando)}>
                  Eliminar
                </button>
              </div>
            </div>
          )}
          {error && <div className="pizarra-estilo-editor__error">{error}</div>}
          <button
            type="button"
            className="pizarra-colores__otro"
            onClick={() => setEditor({ titulo: "Crear el tuyo", inicial: camposDe(actual, "Mi estilo") })}
          >
            <span className="pizarra-colores__arco" aria-hidden="true" />
            Crear el tuyo
          </button>
          <button type="button" className="pizarra-boton" onClick={desdeEstaPizarra}>
            Guardar el estilo de esta pizarra
          </button>
          <div className="pizarra-datos__nota">
            Cambia los colores (y las letras, si el estilo trae) de todo el tablero, en todas las páginas. Lo nuevo sale con él.
          </div>
        </>
      )}
    </div>,
    contenedor,
  );
}
