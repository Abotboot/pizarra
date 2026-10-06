"use client";

import { MainMenu } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { abrirFondo, useFondo } from "./colores/PanelFondo";
import { abrirTemas } from "./temas/PanelTemas";
import type { ModoRueda } from "./useRuedaRaton";

/**
 * El menú de las tres rayas (arriba a la izquierda).
 *
 * Poner un <MainMenu> propio SUSTITUYE al de Excalidraw entero, así que aquí se
 * repiten sus opciones de fábrica en su mismo orden (copiadas de su
 * `DefaultMainMenu`, versión 0.18.1), menos los enlaces a Excalidraw, y se
 * añade la nuestra.
 *
 * El selector de la rueda usa el mismo `RadioGroup` que el selector de tema de
 * Excalidraw —sus clases y su CSS— para que no desentone. Con texto en vez de
 * iconos, eso sí: el ancho de cada opción se ajusta en app/globals.css.
 */

/**
 * Un ratón, dibujado como el icono de su vecina «Modo oscuro» (caja de 20×20,
 * trazo del color del texto y de grosor 1, medido) para que no desentone.
 */
const IconoRaton = (
  <svg
    aria-hidden="true"
    focusable="false"
    role="img"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5.5" y="2.5" width="9" height="15" rx="4.5" />
    <path d="M10 5.5v3" />
  </svg>
);

/** Una paleta (Plan 13, «Tema de colores»), con el mismo trazo que el ratón. */
const IconoPaleta = (
  <svg
    aria-hidden="true"
    focusable="false"
    role="img"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10 3.3a6.7 6.7 0 1 0 0 13.4c1 0 1.3-.8 1-1.5-.4-.9.3-1.8 1.3-1.8h1.9a2.5 2.5 0 0 0 2.5-2.5c0-4.1-3-7.6-6.7-7.6z" />
    <circle cx="6.7" cy="9.2" r=".8" />
    <circle cx="9.2" cy="6.2" r=".8" />
    <circle cx="12.9" cy="7.1" r=".8" />
  </svg>
);

/** Un lienzo con su fondo a medias (Plan 27: «Fondo del lienzo»), con el mismo trazo. */
const IconoFondo = (
  <svg
    aria-hidden="true"
    focusable="false"
    role="img"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" />
    <path d="M3.5 12.5 12.5 3.5" />
    <path d="M3.5 8.5 8.5 3.5" />
  </svg>
);

/**
 * «Fondo del lienzo» (Plan 27, opción 5A): su paleta se abre al lado del menú
 * (components/colores/PanelFondo.tsx), como «Estilo». A la derecha, el color
 * puesto. En una página de solo lectura (bloqueada) no sale, como el selector de
 * fábrica al que sustituye.
 */
function FilaFondo({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const { fondo, soloVista } = useFondo(api);
  if (!api || soloVista) return null;
  return (
    <MainMenu.Item icon={IconoFondo} onSelect={() => abrirFondo(true)}>
      <span className="pizarra-fondo__fila">
        Fondo del lienzo
        <i className="pizarra-fondo__punto" style={{ backgroundColor: fondo }} aria-hidden="true" />
      </span>
    </MainMenu.Item>
  );
}

const OPCIONES_RUEDA: { valor: ModoRueda; texto: string; ayuda: string }[] = [
  {
    valor: "desplazar",
    texto: "Desplazar",
    ayuda: "La rueda mueve el tablero. Ctrl + rueda hace zoom",
  },
  {
    valor: "zoom",
    texto: "Zoom",
    ayuda: "La rueda acerca y aleja, como en Miro",
  },
];

export function MenuPrincipal({
  api,
  rueda,
  alCambiarRueda,
}: {
  api: ExcalidrawImperativeAPI | null;
  rueda: ModoRueda;
  alCambiarRueda: (modo: ModoRueda) => void;
}) {
  return (
    <MainMenu>
      <MainMenu.DefaultItems.LoadScene />
      <MainMenu.DefaultItems.SaveToActiveFile />
      <MainMenu.DefaultItems.Export />
      <MainMenu.DefaultItems.SaveAsImage />
      <MainMenu.DefaultItems.SearchMenu />
      <MainMenu.DefaultItems.Help />
      <MainMenu.DefaultItems.ClearCanvas />
      {/* Sin el apartado «Excalidraw links» de fábrica (GitHub, redes y Discord
          de Excalidraw): llevaban fuera de la Pizarra. Decisión de Alejandro,
          2026-09-27. El aviso de la licencia MIT no está aquí: sigue en su
          sitio (vendor/excalidraw/LICENSE). */}
      <MainMenu.Separator />
      <MainMenu.DefaultItems.ToggleTheme />
      <MainMenu.ItemCustom className="dropdown-menu-item-bare pizarra-rueda">
        {/* Mismo hueco de icono que las demás filas: sin él, el texto
            empezaba 36 px más a la izquierda que el de sus vecinas. */}
        <div className="dropdown-menu-item__icon">{IconoRaton}</div>
        <span className="dropdown-menu-item__text">Rueda del ratón</span>
        <div className="RadioGroup" role="radiogroup" aria-label="Qué hace la rueda del ratón">
          {OPCIONES_RUEDA.map((o) => (
            <div
              key={o.valor}
              className={`RadioGroup__choice${o.valor === rueda ? " active" : ""}`}
              title={o.ayuda}
            >
              <input
                name="pizarra-rueda"
                type="radio"
                checked={o.valor === rueda}
                onChange={() => alCambiarRueda(o.valor)}
                aria-label={o.ayuda}
              />
              {o.texto}
            </div>
          ))}
        </div>
      </MainMenu.ItemCustom>
      {/* Plan 13: los temas de colores, encima de «Fondo del lienzo» (su panel,
          components/temas/PanelTemas.tsx) */}
      <MainMenu.Item icon={IconoPaleta} onSelect={() => abrirTemas(true)}>
        Estilo
      </MainMenu.Item>
      <FilaFondo api={api} />
    </MainMenu>
  );
}
