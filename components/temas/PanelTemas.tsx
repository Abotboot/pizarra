"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { CambioTodas } from "../paginas/usePaginas";
import { temaAElementos } from "./aplicar";
import { TEMA_PIZARRA, TEMAS, TONOS, temaPropio, type Tema } from "./catalogo";
import { crearRecolor } from "./recolorear";
import { setTemaElegido, suscribirTema, temaElegido } from "./eleccion";
import "./temas.css";

/**
 * «Tema de colores» (Plan 13, en el menú ☰ encima de «Fondo del lienzo»): los
 * 8 temas hechos y «Crear el tuyo». Elegir uno cambia los colores de TODO el
 * tablero, en todas las páginas (usePaginas `cambiarTodas`): en la página que
 * se ve, Ctrl+Z lo quita; el aviso «Tema aplicado · Deshacer», de todas. Lo
 * nuevo (las paletas de la barra de encima, gráficos y tablas) sale con él.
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

function Muestra({ tema }: { tema: Tema }) {
  return (
    <span className="pizarra-temas__muestra" style={{ backgroundColor: tema.fondo, borderColor: tema.grisClaro }}>
      <i style={{ backgroundColor: tema.tinta }} />
      {tema.fuertes.map((c, i) => (
        <i key={i} style={{ backgroundColor: c }} />
      ))}
      <b style={{ backgroundColor: tema.claros[0] }} />
      <b style={{ backgroundColor: tema.claros[4] }} />
      <b style={{ backgroundColor: tema.claros[2] }} />
    </span>
  );
}

export function PanelTemas({
  api,
  cambiarTodas,
}: {
  api: ExcalidrawImperativeAPI | null;
  cambiarTodas: (cambio: CambioTodas, mensaje: string, alDeshacer?: () => void) => Promise<boolean>;
}) {
  const visible = useSyncExternalStore(suscribir, () => abierto, () => false);
  const actual = useSyncExternalStore(suscribirTema, temaElegido, () => TEMA_PIZARRA);
  const caja = useRef<HTMLDivElement>(null);
  const [propio, setPropio] = useState<{ fondo: string; tinta: string; fuertes: string[] } | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") abrirTemas(false);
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
  }, [visible]);

  if (!visible || !api) return null;
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;

  const aplicar = async (nuevo: Tema) => {
    if (trabajando) return;
    const anterior = temaElegido();
    if (JSON.stringify(anterior) === JSON.stringify(nuevo)) return;
    setTrabajando(true);
    try {
      const hecho = await cambiarTodas(
        (elementos) => ({ elementos: temaAElementos(elementos, anterior, nuevo, TEMAS), fondo: nuevo.fondo }),
        `Tema «${nuevo.nombre}» aplicado`,
        () => setTemaElegido(anterior),
      );
      if (hecho) {
        setTemaElegido(nuevo);
        // lo siguiente que se dibuje con los colores de Excalidraw, también
        const r = crearRecolor(anterior, nuevo);
        const s = api.getAppState();
        api.updateScene({
          appState: {
            currentItemStrokeColor: r(s.currentItemStrokeColor),
            currentItemBackgroundColor: r(s.currentItemBackgroundColor),
          },
        });
      }
    } finally {
      setTrabajando(false);
    }
  };

  const creado = propio && temaPropio(propio.fondo, propio.tinta, propio.fuertes);

  return createPortal(
    <div ref={caja} className="pizarra-temas" role="dialog" aria-label="Tema de colores" aria-busy={trabajando || undefined}>
      <div className="pizarra-temas__cabecera">
        <span className="pizarra-panel__titulo">Tema de colores</span>
        <button type="button" className="pizarra-boton-icono" aria-label="Cerrar" onClick={() => abrirTemas(false)}>
          <IconX />
        </button>
      </div>
      <div className="pizarra-temas__lista">
        {TEMAS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="pizarra-temas__tema"
            aria-pressed={actual.id === t.id}
            disabled={trabajando}
            onClick={() => void aplicar(t)}
          >
            <Muestra tema={t} />
            <span>{t.nombre}</span>
          </button>
        ))}
      </div>
      {propio ? (
        <div className="pizarra-temas__propio">
          <div className="pizarra-temas__colores">
            {(
              [
                ["Fondo", propio.fondo, (c: string) => setPropio({ ...propio, fondo: c })],
                ["Tinta", propio.tinta, (c: string) => setPropio({ ...propio, tinta: c })],
                ...propio.fuertes.map(
                  (c, i) => [TONOS[i], c, (v: string) => setPropio({ ...propio, fuertes: propio.fuertes.map((x, j) => (j === i ? v : x)) })] as const,
                ),
              ] as const
            ).map(([nombre, valor, cambiar]) => (
              <label key={nombre} className="pizarra-temas__color">
                {/* el círculo de todos los colores; el selector, escondido detrás */}
                <span
                  className="pizarra-estuche__color"
                  style={{ "--pizarra-color": valor } as CSSProperties}
                  aria-hidden="true"
                />
                <input
                  type="color"
                  className="pizarra-estuche__selector"
                  aria-label={nombre}
                  value={valor}
                  onChange={(e) => cambiar(e.target.value)}
                />
                <span>{nombre}</span>
              </label>
            ))}
          </div>
          {creado && <Muestra tema={creado} />}
          <div className="pizarra-temas__acciones">
            <button type="button" className="pizarra-boton" onClick={() => setPropio(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="pizarra-boton pizarra-boton--principal"
              disabled={!creado || trabajando}
              onClick={() => creado && void aplicar(creado)}
            >
              Aplicar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="pizarra-colores__otro"
          onClick={() => setPropio({ fondo: actual.fondo, tinta: actual.tinta, fuertes: [...actual.fuertes] })}
        >
          <span className="pizarra-colores__arco" aria-hidden="true" />
          Crear el tuyo
        </button>
      )}
      <div className="pizarra-datos__nota">
        Cambia los colores de todo el tablero, en todas las páginas. Se recuerda en este navegador.
      </div>
    </div>,
    contenedor,
  );
}
