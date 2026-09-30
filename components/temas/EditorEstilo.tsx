"use client";

import { useRef, useState, type CSSProperties } from "react";
import { estiloPropio, type CamposEstilo } from "@/lib/estilos/modelo";
import { LETRAS } from "@/lib/mcp/esquemas";
import { InterruptorFila } from "../comunes/Interruptor";
import { ListaLetra } from "../comunes/ListaDesplegable";
import { TONOS } from "./catalogo";
import { VistaEstilo } from "./VistaEstilo";

/**
 * Plan 20: el editor de un estilo (opción 3 A de Alejandro): los controles a la
 * izquierda (nombre, fondo, tinta, los 6 colores, el color de «lo importante» y
 * las letras) y a la derecha un tablero de ejemplo que cambia al momento. Lo usan
 * «Crear el tuyo», «Duplicar», «Cambiar» y «Guardar el estilo de esta pizarra».
 */

const nombreDeLetra = (n: number) => Object.entries(LETRAS).find(([, v]) => v === n)?.[0] ?? "Inter";

export function EditorEstilo({
  titulo,
  inicial,
  trabajando,
  error,
  alCancelar,
  alGuardar,
}: {
  titulo: string;
  inicial: CamposEstilo;
  trabajando: boolean;
  error: string | null;
  alCancelar: () => void;
  alGuardar: (c: CamposEstilo) => void;
}) {
  const [c, setC] = useState<CamposEstilo>(inicial);
  const nombreAlEntrar = useRef(inicial.nombre);
  const estilo = estiloPropio(c);
  const color = (nombre: string, valor: string, cambiar: (v: string) => void) => (
    <label key={nombre} className="pizarra-temas__color">
      <span className="pizarra-estuche__color" style={{ "--pizarra-color": valor } as CSSProperties} aria-hidden="true" />
      <input type="color" className="pizarra-estuche__selector" aria-label={nombre} value={valor} onChange={(e) => cambiar(e.target.value)} />
      <span>{nombre}</span>
    </label>
  );
  return (
    <div className="pizarra-estilo-editor">
      <div className="pizarra-estilo-editor__controles">
        <span className="pizarra-panel__titulo">{titulo}</span>
        <label className="pizarra-estilo-editor__campo">
          <span>Nombre</span>
          <input
            className="pizarra-casilla"
            value={c.nombre}
            maxLength={120}
            onChange={(e) => setC({ ...c, nombre: e.target.value })}
            onFocus={() => (nombreAlEntrar.current = c.nombre)}
            onKeyDown={(e) => {
              // las teclas no van a la pizarra; Escape deshace lo tecleado y sale
              // de la casilla (la regla de comunes/escape.ts); Enter, sale
              e.stopPropagation();
              if (e.key === "Escape") {
                setC((v) => ({ ...v, nombre: nombreAlEntrar.current }));
                e.currentTarget.blur();
              } else if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </label>
        <div className="pizarra-temas__colores">
          {color("Fondo", c.fondo, (v) => setC({ ...c, fondo: v }))}
          {color("Tinta", c.tinta, (v) => setC({ ...c, tinta: v }))}
          {c.fuertes.map((valor, i) => color(TONOS[i], valor, (v) => setC({ ...c, fuertes: c.fuertes.map((x, j) => (j === i ? v : x)) })))}
        </div>
        <div className="pizarra-estilo-editor__campo">
          <span>Color de lo importante</span>
          <div className="pizarra-estilo-editor__acentos">
            {c.fuertes.map((valor, i) => (
              <button
                key={i}
                type="button"
                className="pizarra-estilo-editor__acento"
                style={{ backgroundColor: valor }}
                aria-label={TONOS[i]}
                aria-pressed={c.acento === i}
                data-nombre={TONOS[i]}
                onClick={() => setC({ ...c, acento: i })}
              />
            ))}
          </div>
        </div>
        <InterruptorFila
          nombre="Sus propias letras"
          encendido={!!c.letras}
          alCambiar={() => setC({ ...c, letras: c.letras ? null : { titulo: "Montserrat", cuerpo: "Inter" } })}
        />
        {c.letras && (
          <>
            <div className="pizarra-estilo-editor__campo">
              <span>Letra de los títulos</span>
              <ListaLetra valor={LETRAS[c.letras.titulo] ?? null} enCaja alCambiar={(l) => setC({ ...c, letras: { ...c.letras!, titulo: nombreDeLetra(l) } })} />
            </div>
            <div className="pizarra-estilo-editor__campo">
              <span>Letra del texto</span>
              <ListaLetra valor={LETRAS[c.letras.cuerpo] ?? null} enCaja alCambiar={(l) => setC({ ...c, letras: { ...c.letras!, cuerpo: nombreDeLetra(l) } })} />
            </div>
          </>
        )}
        {error && <div className="pizarra-estilo-editor__error">{error}</div>}
      </div>
      <div className="pizarra-estilo-editor__vista">{estilo ? <VistaEstilo estilo={estilo} /> : <div className="pizarra-datos__nota">Ponle un nombre</div>}</div>
      {/* a lo ancho y a la derecha, como en las ventanas de confirmar (en la columna de los controles no cabían en una línea) */}
      <div className="pizarra-estilo-editor__acciones">
        <button type="button" className="pizarra-boton" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="button" className="pizarra-boton pizarra-boton--principal" disabled={!estilo || trabajando} onClick={() => alGuardar(c)}>
          Guardar y aplicar
        </button>
      </div>
    </div>
  );
}
