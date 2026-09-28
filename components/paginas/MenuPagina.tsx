"use client";

import {
  IconClipboard,
  IconCopy,
  IconDownload,
  IconFiles,
  IconLink,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconSquarePlus,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { TITULO_MAX } from "@/lib/paginas";
import type { PaginaResumen } from "@/lib/tipos-pizarra";

/**
 * El menú «⋯» de una página (maqueta aprobada, calcado del de Canva): el
 * título arriba (se escribe ahí mismo), Copiar, Pegar, Duplicar, Eliminar la
 * página, Añadir una página, Bloquear la página, Descargar página y Copiar el
 * enlace. Sin «Ocultar» ni «Notas» (en Canva son para presentaciones).
 * Se cierra con Escape, pinchando fuera o al elegir algo.
 */

export type AccionPagina =
  | "copiar"
  | "pegar"
  | "duplicar"
  | "eliminar"
  | "anadir"
  | "bloquear"
  | "descargar"
  | "enlace";

export function MenuPagina({
  pagina,
  unica,
  hayCopiada,
  estilo,
  alTitulo,
  alAccion,
  alCerrar,
}: {
  pagina: PaginaResumen;
  /** La única página: no se puede eliminar. */
  unica: boolean;
  hayCopiada: boolean;
  estilo: CSSProperties;
  alTitulo: (titulo: string) => void;
  alAccion: (accion: AccionPagina) => void;
  alCerrar: () => void;
}) {
  const [titulo, setTitulo] = useState(pagina.titulo);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  /** Escape en el título: al cerrar, el campo pierde el foco y NO se guarda lo escrito. */
  const cancelado = useRef(false);

  useEffect(() => {
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) alCerrar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelado.current = true;
        alCerrar();
      }
    };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [alCerrar]);

  const guardarTitulo = () => {
    if (cancelado.current) return;
    const limpio = titulo.replace(/\s+/g, " ").trim();
    if (limpio !== pagina.titulo) alTitulo(limpio);
  };

  const fila = (accion: AccionPagina, icono: ReactNode, texto: string, apagada = false, motivo?: string) => (
    <button
      type="button"
      className="pizarra-pagina-menu__fila"
      disabled={apagada}
      title={apagada ? motivo : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        alAccion(accion);
        alCerrar();
      }}
    >
      {icono}
      <span>{texto}</span>
    </button>
  );

  return (
    <div ref={caja} className="pizarra-pagina-menu" role="menu" aria-label="Opciones de la página" style={estilo}>
      <label className="pizarra-pagina-menu__titulo">
        <input
          ref={campo}
          value={titulo}
          maxLength={TITULO_MAX}
          placeholder="Añade un título a la página"
          aria-label="Título de la página"
          onChange={(e) => setTitulo(e.target.value)}
          onBlur={guardarTitulo}
          onKeyDown={(e) => {
            e.stopPropagation(); // que no lleguen a la pizarra (Supr, letras…)
            if (e.key === "Enter") {
              guardarTitulo();
              alCerrar();
            } else if (e.key === "Escape") {
              e.preventDefault();
              cancelado.current = true;
              alCerrar();
            }
          }}
        />
        <IconPencil aria-hidden="true" />
      </label>
      <div className="pizarra-pagina-menu__grupo">
        {fila("copiar", <IconCopy />, "Copiar")}
        {fila("pegar", <IconClipboard />, "Pegar", !hayCopiada, "Primero copia una página")}
        {fila("duplicar", <IconFiles />, "Duplicar")}
        {fila("eliminar", <IconTrash />, "Eliminar la página", unica, "Es la única página")}
      </div>
      <div className="pizarra-pagina-menu__grupo">
        {fila("anadir", <IconSquarePlus />, "Añadir una página")}
        {fila(
          "bloquear",
          pagina.bloqueada ? <IconLockOpen /> : <IconLock />,
          pagina.bloqueada ? "Desbloquear la página" : "Bloquear la página",
        )}
      </div>
      <div className="pizarra-pagina-menu__grupo">
        {fila("descargar", <IconDownload />, "Descargar página")}
        {fila("enlace", <IconLink />, "Copiar el enlace a esta página")}
      </div>
    </div>
  );
}
