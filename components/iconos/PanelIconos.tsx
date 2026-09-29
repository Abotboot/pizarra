"use client";

import { IconChevronLeft } from "@tabler/icons-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useMemo, useRef, useState } from "react";
import { IconoGrosor } from "../formas/BarraForma";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { buscarIconos, type EntradaIcono } from "./buscar";
import { CATEGORIAS, GROSORES } from "./categorias";
import { ListaDesplegable } from "../comunes/ListaDesplegable";
import { cargarGrosor, cargarIndice, trazosDe, type Trazos } from "./datos";
import { insertarIcono } from "./insertar";
import "./iconos.css";

/**
 * «Más elementos» → ICONOS (Plan 13): la biblioteca Phosphor (MIT), servida
 * desde la propia Pizarra (public/iconos). Dentro del panel del «+»
 * (components/masElementos/PanelMas.tsx), con «‹» para volver.
 *
 * - Buscar en inglés (los nombres de Phosphor) o en español (unas 150
 *   palabras de las más usadas: components/iconos/buscar.ts).
 * - Las categorías en español, sin la de marcas (logos con dueño).
 * - 4 grosores (Fino, Ligero, Normal, Grueso); el elegido se recuerda en este
 *   navegador (`pizarra-iconos`).
 * - Un clic pone el icono en el centro de lo que se ve (48 px en pantalla) y el
 *   panel sigue abierto, para poner otro.
 */

const CLAVE = "pizarra-iconos";
const MAXIMO = 240;

const grosorGuardado = () => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "null")?.grosor;
    return GROSORES.some((x) => x.id === g) ? (g as string) : "regular";
  } catch {
    return "regular";
  }
};

function Dibujo({ trazos }: { trazos: Trazos }) {
  return (
    <svg viewBox="0 0 256 256" aria-hidden="true" fill="currentColor">
      {trazos.map((t, i) =>
        typeof t === "string" ? <path key={i} d={t} /> : <path key={i} d={t[0]} opacity={t[1]} />,
      )}
    </svg>
  );
}

export function PanelIconos({
  api,
  contenedor,
  alVolver,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  alVolver: () => void;
  alCerrar: () => void;
}) {
  const [indice, setIndice] = useState<EntradaIcono[] | null>(null);
  const [trazos, setTrazos] = useState<Record<string, string | Trazos> | null>(null);
  const [consulta, setConsulta] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const [grosor, setGrosor] = useState(grosorGuardado);
  const [error, setError] = useState(false);
  const buscador = useRef<HTMLInputElement>(null);
  const nombres = useNombreAlPasar();

  useEffect(() => {
    let vivo = true;
    cargarIndice()
      .then((i) => vivo && setIndice(i))
      .catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    let vivo = true;
    // (hasta que llegan, se ven los del grosor de antes)
    cargarGrosor(grosor)
      .then((t) => vivo && setTrazos(t))
      .catch(() => vivo && setError(true));
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ grosor }));
    } catch {
      // sin almacenamiento: dura lo que la pestaña
    }
    return () => {
      vivo = false;
    };
  }, [grosor]);

  // a escribir nada más abrirlo
  useEffect(() => {
    buscador.current?.focus({ preventScroll: true });
  }, []);

  const resultados = useMemo(
    () => (indice ? buscarIconos(indice, consulta, categoria, MAXIMO) : []),
    [indice, consulta, categoria],
  );

  const poner = (nombre: string) => {
    const t = trazos && trazosDe(trazos, nombre);
    if (!t) return;
    insertarIcono(api, nombre, grosor, t);
    // el foco, al lienzo: los atajos (Supr, las flechas) van al icono puesto
    contenedor.focus({ preventScroll: true });
  };

  return (
    <div className="pizarra-iconos" {...nombres.props}>
      <div className="pizarra-iconos__cabecera">
        <button
          type="button"
          className="pizarra-boton-icono"
          aria-label="Volver a Más elementos"
          data-nombre="Más elementos"
          onMouseDown={(e) => e.preventDefault()}
          onClick={alVolver}
        >
          <IconChevronLeft aria-hidden="true" />
        </button>
        <span className="pizarra-panel__titulo">Iconos</span>
      </div>
      <input
        ref={buscador}
        className="pizarra-casilla pizarra-iconos__buscar"
        type="search"
        placeholder="Buscar: casa, reloj, dinero…"
        aria-label="Buscar un icono"
        value={consulta}
        onChange={(e) => setConsulta(e.target.value)}
        // las teclas se quedan aquí (no son atajos de la pizarra)
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && resultados[0]) poner(resultados[0]);
          // la regla de Escape de toda la Pizarra: con algo escrito, el 1.º lo
          // borra y sale de la casilla; sin nada, vuelve a «Más elementos»
          if (e.key === "Escape") {
            e.preventDefault();
            if (consulta) {
              setConsulta("");
              e.currentTarget.blur();
            } else alVolver();
          }
        }}
      />
      {/* la lista propia de la Pizarra (no la de Windows), como «Letra» */}
      <ListaDesplegable<string | null>
        valor={categoria}
        grupos={[
          {
            opciones: [
              { valor: null, texto: "Todas las categorías" },
              ...CATEGORIAS.map((c) => ({ valor: c.id, texto: c.nombre })),
            ],
          },
        ]}
        alCambiar={setCategoria}
        nombre="Categoría"
        enCaja
      />
      {/* los MISMOS botones que el grosor en la barra del icono (2026-09-29):
          4 rayas, cada una con su nombre al pasar el ratón */}
      <div className="pizarra-barra-forma__opciones" role="group" aria-label="Grosor">
        {GROSORES.map((g, n) => (
          <button
            key={g.id}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={g.nombre}
            data-nombre={g.nombre}
            aria-pressed={g.id === grosor}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setGrosor(g.id)}
          >
            <IconoGrosor grosor={[1, 2, 4, 8][n] ?? 2} />
          </button>
        ))}
      </div>
      <div className="pizarra-iconos__rejilla" role="listbox" aria-label="Iconos">
        {error ? (
          <span className="pizarra-iconos__vacio">No se han podido cargar los iconos.</span>
        ) : !indice || !trazos ? (
          <span className="pizarra-iconos__vacio">Cargando…</span>
        ) : resultados.length ? (
          resultados.map((nombre) => {
            const t = trazosDe(trazos, nombre);
            return (
              t && (
                <button
                  key={nombre}
                  type="button"
                  role="option"
                  aria-selected={false}
                  aria-label={nombre}
                  data-nombre={nombre.replace(/-/g, " ")}
                  className="pizarra-iconos__icono"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => poner(nombre)}
                >
                  <Dibujo trazos={t} />
                </button>
              )
            );
          })
        ) : (
          <span className="pizarra-iconos__vacio">Ningún icono se llama así. Prueba en inglés.</span>
        )}
      </div>
      <div className="pizarra-iconos__pie">
        Iconos de Phosphor (licencia MIT) ·{" "}
        <a href="/creditos" target="_blank" rel="noopener noreferrer">
          Créditos
        </a>
      </div>
      {nombres.etiqueta}
    </div>
  );
}
