"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useSyncExternalStore } from "react";
import { Interruptor } from "../comunes/Interruptor";
import { BarraYCasilla, GROSOR_MAXIMO, GROSORES, IconoGrosor } from "./BarraForma";
import { temaElegido } from "../temas/eleccion";
import { bordesDe, rellenosDe } from "../temas/paletas";
import { Colores, colorBase, useColoresUsados } from "./Colores";
import { getEstiloNuevas, setEstiloNuevas, suscribirEstiloNuevas } from "./estiloNuevas";
import { useNombreAlPasar } from "./NombreAlPasar";

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/**
 * Los interruptores «Relleno» y «Borde», debajo de la cuadrícula de «Formas»
 * (2026-09-28, maqueta aprobada). Calcados del interruptor «Formas perfectas»
 * del estuche (el mismo componente) y, dentro, los mismos colores y controles
 * que la barra de encima de la forma. Lo elegido vive en `estiloNuevas.ts`.
 */
export function PanelEstilo({ api }: { api: ExcalidrawImperativeAPI }) {
  const { relleno, borde } = useSyncExternalStore(suscribirEstiloNuevas, getEstiloNuevas, getEstiloNuevas);
  const usados = useColoresUsados(api);
  // el nombre de cada color al pasar el ratón («Azul claro»…)
  const nombres = useNombreAlPasar();
  return (
    <div className="pizarra-formas__estilo" {...nombres.props}>
      <Interruptor
        nombre="Relleno"
        ayuda="Las formas nuevas salen rellenas"
        encendido={relleno.activo}
        alCambiar={() => setEstiloNuevas({ relleno: { activo: !relleno.activo } })}
      >
        {relleno.activo && (
          <div className="pizarra-formas__estilo-dentro">
            <div className="pizarra-estuche__titulo">Color de dentro</div>
            <Colores
              colores={rellenosDe(temaElegido())}
              elegido={relleno.color}
              lista="comun"
              usados={usados}
              alElegir={(color) => setEstiloNuevas({ relleno: { color: colorBase(color) } })}
            />
            <div className="pizarra-estuche__titulo">Opacidad del relleno</div>
            <BarraYCasilla
              valor={relleno.opacidad}
              min={10}
              max={100}
              etiqueta="Opacidad del relleno"
              alCambiar={(opacidad) => setEstiloNuevas({ relleno: { opacidad } })}
            />
          </div>
        )}
      </Interruptor>
      <Interruptor
        nombre="Borde"
        ayuda="Las formas nuevas salen con este borde"
        encendido={borde.activo}
        alCambiar={() => setEstiloNuevas({ borde: { activo: !borde.activo } })}
      >
        {borde.activo && (
          <div className="pizarra-formas__estilo-dentro">
            {/* el orden del «Borde» de la barra: grosor y después color. Sin «Estilo»,
                «Esquinas» ni «Sin borde», a propósito: una forma nueva sale continua y
                con esquinas rectas (como en Miro), y sin borde es apagar este
                interruptor; se cambia después, en su barra */}
            <div className="pizarra-estuche__titulo">Grosor</div>
            <div className="pizarra-barra-forma__opciones">
              {GROSORES.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="pizarra-estuche__grosor"
                  aria-label={`Grosor ${g}`}
                  data-nombre={`Grosor ${g}`}
                  aria-pressed={borde.grosor === g}
                  onMouseDown={sinFoco}
                  onClick={() => setEstiloNuevas({ borde: { grosor: g } })}
                >
                  <IconoGrosor grosor={g} />
                </button>
              ))}
            </div>
            <BarraYCasilla
              valor={borde.grosor}
              min={1}
              max={GROSOR_MAXIMO}
              etiqueta="Grosor"
              alCambiar={(grosor) => setEstiloNuevas({ borde: { grosor } })}
            />
            <div className="pizarra-estuche__titulo">Color del borde</div>
            <Colores
              colores={bordesDe(temaElegido())}
              elegido={borde.color}
              lista="comun"
              usados={usados}
              alElegir={(color) => setEstiloNuevas({ borde: { color: colorBase(color) } })}
            />
          </div>
        )}
      </Interruptor>
      {nombres.etiqueta}
    </div>
  );
}
