"use client";

import { IconCheck, IconCopy, IconPin, IconTrash } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent as PunteroReact,
} from "react";
import { colorFijable } from "../../lib/colores";
import type { ControlFijos } from "../colores/fijos";
import { copiarTexto } from "../comunes/copiar";
import { useEncajar } from "../comunes/encajar";
import { esCasillaDe } from "../comunes/escape";
import { devolverFocoALaPizarra } from "../comunes/foco";

/**
 * Una MUESTRA de color con su ETIQUETA (Plan 26, «B+» elegida por Alejandro sobre
 * maqueta): al pasar el ratón por ella (o tocarla con el dedo, o llegar con el
 * teclado) sale una etiqueta negra con el nombre, el código (un clic lo copia),
 * el botón de copiar y, si la paleta tiene «Fijos», la papelera roja («Quitar de
 * Fijos», en un fijo) o la chincheta («Fijar», en un reciente).
 *
 * - La etiqueta CUELGA de la celda de su muestra (no va en un portal: las
 *   ventanitas se cierran con cualquier clic fuera de su caja) y sale encima; si
 *   arriba no cabe, debajo, y se corre de lado (`useEncajar`, que ya sabe de
 *   cajas que recortan).
 * - Ratón: aparece a los 150 ms y se va a los 250 ms de salir (y no se va si se
 *   pasa de la muestra a la etiqueta). Dedo: se queda hasta tocar fuera o
 *   Escape. Teclado: sale con el foco y se va al salir de la celda.
 * - Escape cierra primero la etiqueta; el siguiente, la ventanita.
 * - Solo una a la vez en toda la pizarra.
 */

type Modo = "raton" | "tactil" | "teclado" | "aviso";

const ESPERA_ABRIR_MS = 150;
const ESPERA_CERRAR_MS = 250;
const DURA_AVISO_MS = 3000;
const DURA_COPIADO_MS = 1200;

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

// ── Una sola etiqueta abierta ───────────────────────────────────────────────
let cerrarActiva: (() => void) | null = null;

// ── Avisos que sobreviven al cambio de sitio de la muestra ──────────────────
// Fijar o quitar mueve la muestra de fila al momento (se ve ya); si el guardado
// falla, vuelve y la muestra nueva es otra (nace sin su estado): su aviso
// espera aquí a que ella lo recoja. Solo la recoge una muestra de LA MISMA paleta
// (en una ventanita hay varias con la misma lista: Relleno y Borde).
let pendiente: { color: string; paleta: string; texto: string; hasta: number } | null = null;
const oyentesAviso = new Set<() => void>();
function anunciar(color: string, paleta: string, texto: string) {
  pendiente = { color, paleta, texto, hasta: Date.now() + 5000 };
  oyentesAviso.forEach((o) => o());
}

export function MuestraColor({
  color,
  nombre,
  marcada,
  alElegir,
  fijos,
  esFijo,
  deSiempre,
  paleta,
}: {
  color: string;
  nombre: string;
  marcada: boolean;
  alElegir: (color: string) => void;
  /** Sin esto (paleta cerrada), la etiqueta solo deja copiar el código. */
  fijos: ControlFijos | null;
  /** ¿Está en la fila «Fijos»? (si no, en «Recientes») */
  esFijo: boolean;
  /** ¿Es de los de siempre de esta paleta? (fijarlo no gasta uno de los 12; quitarlo se apunta) */
  deSiempre: boolean;
  /** Quién es la paleta (un `useId` de Colores.tsx): un aviso de fallo sale solo en la suya. */
  paleta: string;
}) {
  const codigo = (colorFijable(color) ?? color).toUpperCase();
  const [modo, setModo] = useState<Modo | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<"si" | "no" | null>(null);
  const celda = useRef<HTMLSpanElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const etiqueta = useRef<HTMLSpanElement>(null);
  const espera = useRef<number | null>(null);
  const esperaCopiado = useRef<number | null>(null);
  const tipo = useRef<string>("mouse");

  const limpiar = () => {
    if (espera.current !== null) window.clearTimeout(espera.current);
    espera.current = null;
  };
  const cerrar = useCallback(() => {
    setModo(null);
    setAviso(null);
    setCopiado(null);
  }, []);
  const abrir = useCallback(
    (nuevo: Modo) => {
      if (cerrarActiva && cerrarActiva !== cerrar) cerrarActiva();
      cerrarActiva = cerrar;
      setModo(nuevo);
    },
    [cerrar],
  );

  // colocada a la vista (encima, o debajo si arriba no cabe; corrida de lado)
  useEncajar(etiqueta, modo !== null);

  useEffect(
    () => () => {
      if (cerrarActiva === cerrar) cerrarActiva = null;
      if (espera.current !== null) window.clearTimeout(espera.current);
      if (esperaCopiado.current !== null) window.clearTimeout(esperaCopiado.current);
    },
    [cerrar],
  );

  // Escape la cierra (antes que la ventanita), y un toque o clic fuera
  useEffect(() => {
    if (!modo) return;
    const alTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || esCasillaDe(e.target, document.documentElement)) return;
      // una etiqueta que ya no se ve (su panel se plegó sin desmontarse) no se come la tecla
      if (!celda.current?.isConnected || !etiqueta.current?.offsetParent) {
        cerrar();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      cerrar();
    };
    const alPulsar = (e: PointerEvent) => {
      if (!celda.current?.contains(e.target as Node)) cerrar();
    };
    window.addEventListener("keydown", alTecla, true);
    document.addEventListener("pointerdown", alPulsar, true);
    return () => {
      window.removeEventListener("keydown", alTecla, true);
      document.removeEventListener("pointerdown", alPulsar, true);
    };
  }, [modo, cerrar]);

  // un aviso se va solo
  useEffect(() => {
    if (modo !== "aviso") return;
    const t = window.setTimeout(cerrar, DURA_AVISO_MS);
    return () => window.clearTimeout(t);
  }, [modo, cerrar]);

  // si el guardado de esta muestra falló mientras no estaba, lo dice ahora
  useEffect(() => {
    const mirar = () => {
      const p = pendiente;
      if (!p || p.color !== codigo.toLowerCase() || p.paleta !== paleta || Date.now() > p.hasta) return;
      pendiente = null;
      setAviso(p.texto);
      abrir("aviso");
    };
    oyentesAviso.add(mirar);
    const t = window.setTimeout(mirar, 0);
    return () => {
      oyentesAviso.delete(mirar);
      window.clearTimeout(t);
    };
  }, [codigo, paleta, abrir]);

  // ── Ratón ──
  const alEntrar = (e: PunteroReact<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    limpiar();
    if (modo) return;
    espera.current = window.setTimeout(() => abrir("raton"), ESPERA_ABRIR_MS);
  };
  const alSalir = (e: PunteroReact<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    limpiar();
    if (modo === "raton") espera.current = window.setTimeout(cerrar, ESPERA_CERRAR_MS);
  };
  // ── Teclado ──
  const alFoco = (e: FocusEvent<HTMLElement>) => {
    if (e.target === boton.current && e.target.matches(":focus-visible")) abrir("teclado");
  };
  const alDesenfocar = (e: FocusEvent<HTMLElement>) => {
    if (modo === "teclado" && !celda.current?.contains(e.relatedTarget as Node | null)) cerrar();
  };

  const copiar = () => {
    void copiarTexto(codigo, etiqueta.current).then((ok) => {
      if (esperaCopiado.current !== null) window.clearTimeout(esperaCopiado.current);
      setCopiado(ok ? "si" : "no");
      esperaCopiado.current = window.setTimeout(() => setCopiado(null), DURA_COPIADO_MS);
    });
  };

  // uno de los de siempre que se había quitado vuelve a su sitio sin gastar uno de los 12
  const sinSitio = !esFijo && !deSiempre && fijos !== null && !fijos.puedeFijar;
  const accion = async () => {
    if (!fijos) return;
    if (sinSitio) {
      setAviso("Ya tienes 12 fijos: quita alguno para fijar otro");
      return;
    }
    // con el teclado, el foco estaba en este botón y va a desaparecer con la etiqueta
    const teniaFoco = !!etiqueta.current?.contains(document.activeElement);
    // la muestra cambia de fila al momento: esta etiqueta ya no tiene dónde estar
    cerrar();
    if (teniaFoco) devolverFocoALaPizarra();
    const r = await (esFijo ? fijos.quitar(color, deSiempre) : fijos.fijar(color, deSiempre));
    if (!r.ok) anunciar(codigo.toLowerCase(), paleta, r.error === "tope" ? "Ya tienes 12 fijos" : "No se pudo guardar");
  };

  return (
    <span
      ref={celda}
      className="pizarra-colores__celda"
      // el puente invisible hasta la etiqueta (CSS) solo existe mientras se ve
      data-etiqueta={modo ? "" : undefined}
      onPointerEnter={alEntrar}
      onPointerLeave={alSalir}
      onFocus={alFoco}
      onBlur={alDesenfocar}
    >
      <button
        ref={boton}
        type="button"
        className="pizarra-estuche__color"
        // El color va en una variable: en tema oscuro se invierte como en el
        // lienzo (CSS), pero el aro de «elegido» no.
        style={{ "--pizarra-color": color } as CSSProperties}
        aria-label={nombre}
        aria-pressed={marcada}
        onPointerDown={(e) => {
          tipo.current = e.pointerType;
        }}
        onMouseDown={sinFoco}
        onClick={(e) => {
          alElegir(color);
          // con el dedo no hay «pasar el ratón»: al tocar, se pone el color y se queda la etiqueta
          if (e.detail > 0 && tipo.current !== "mouse") abrir("tactil");
        }}
      />
      {modo && (
        // Todo lo que no es un botón (el nombre, el relleno, el aviso) tampoco se queda
        // con el foco: el texto que se escribe en una forma terminaría de escribirse
        <span
          ref={etiqueta}
          className="pizarra-colores__etiqueta"
          role="group"
          aria-label={`${nombre}, ${codigo}`}
          onMouseDown={sinFoco}
        >
          <span className="pizarra-colores__etiqueta-caja">
            <span className="pizarra-colores__etiqueta-fila">
              <span className="pizarra-colores__etiqueta-nombre">{nombre}</span>
              <button
                type="button"
                className="pizarra-colores__codigo"
                title="Copiar el código"
                onMouseDown={sinFoco}
                onClick={copiar}
              >
                {copiado === "si" ? "Copiado" : codigo}
              </button>
              <button
                type="button"
                className="pizarra-colores__icono"
                aria-label="Copiar el código"
                title="Copiar el código"
                onMouseDown={sinFoco}
                onClick={copiar}
              >
                {copiado === "si" ? <IconCheck aria-hidden="true" /> : <IconCopy aria-hidden="true" />}
              </button>
              {fijos && (
                <button
                  type="button"
                  className={`pizarra-colores__icono ${esFijo ? "pizarra-colores__icono--quitar" : "pizarra-colores__icono--fijar"}`}
                  aria-label={esFijo ? "Quitar de Fijos" : "Fijar"}
                  aria-disabled={sinSitio || undefined}
                  title={sinSitio ? "Ya tienes 12 fijos: quita alguno para fijar otro" : esFijo ? "Quitar de Fijos" : "Fijar"}
                  onMouseDown={sinFoco}
                  onClick={accion}
                >
                  {esFijo ? <IconTrash aria-hidden="true" /> : <IconPin aria-hidden="true" />}
                </button>
              )}
            </span>
            {(aviso || copiado === "no") && (
              <span className="pizarra-colores__etiqueta-aviso" role="status">
                {aviso ?? "No se pudo copiar"}
              </span>
            )}
          </span>
        </span>
      )}
    </span>
  );
}
