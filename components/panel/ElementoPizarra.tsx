"use client";

import {
  IconArrowBackUp,
  IconChalkboard,
  IconChevronRight,
  IconDots,
  IconExternalLink,
  IconFolder,
  IconFolderShare,
  IconPencil,
  IconPhotoOff,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconTrashX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  accionEliminarParaSiempre,
  accionEnviarAPapelera,
  accionFavorita,
  accionMoverPizarra,
  accionRenombrarPizarra,
  accionRestaurar,
} from "@/app/acciones";
import { carpetasEnOrden } from "@/lib/carpetas";
import { haceCuanto } from "@/lib/fechas";
import type { Carpeta, PizarraResumen } from "@/lib/tipos-pizarra";
import { CampoNombre } from "./CampoNombre";
import { Desplegable } from "./Desplegable";
import { usePanel } from "./Proveedor";

/**
 * Una pizarra en el panel: como TARJETA (con miniatura) o como FILA de la
 * lista. Las dos comparten nombre, estrella y menú «⋯».
 * En la papelera no se abre: solo se restaura o se elimina para siempre.
 */
export function ElementoPizarra({
  pizarra,
  carpetas,
  forma,
  enPapelera,
}: {
  pizarra: PizarraResumen;
  carpetas: Carpeta[];
  forma: "tarjeta" | "fila";
  enPapelera: boolean;
}) {
  const router = useRouter();
  const { ejecutar, confirmar } = usePanel();
  const [renombrando, setRenombrando] = useState(false);
  const [sinMiniatura, setSinMiniatura] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const [cortado, setCortado] = useState(false);

  const enlace = `/p/${pizarra.id}`;
  const carpeta = carpetas.find((c) => c.id === pizarra.carpetaId) ?? null;
  const cuando = enPapelera
    ? `En la papelera desde ${haceCuanto(pizarra.borradaEn ?? pizarra.actualizadaEn)}`
    : `Editada ${haceCuanto(pizarra.actualizadaEn)}`;

  const renombrar = (nombre: string | null) => {
    setRenombrando(false);
    if (nombre && nombre !== pizarra.nombre) ejecutar(() => accionRenombrarPizarra(pizarra.id, nombre));
  };

  const eliminar = async () => {
    const si = await confirmar({
      titulo: `¿Eliminar «${pizarra.nombre}» para siempre?`,
      texto: "Se borra la pizarra con todas sus imágenes. No se puede deshacer.",
      boton: "Eliminar para siempre",
      peligro: true,
    });
    if (si) ejecutar(() => accionEliminarParaSiempre(pizarra.id));
  };

  const nombre = renombrando ? (
    <CampoNombre
      className="renombrar"
      inicial={pizarra.nombre}
      etiqueta="Nuevo nombre de la pizarra"
      alTerminar={renombrar}
    />
  ) : (
    <span
      className={forma === "tarjeta" ? "tarjeta__nombre" : undefined}
      // En la tarjeta, el nombre entero sale en la etiqueta negra (opción 1 A,
      // 2026-10-01), y solo si está cortado; en la fila, el `title` de siempre
      title={forma === "tarjeta" ? undefined : pizarra.nombre}
      onPointerEnter={(e) => {
        const el = e.currentTarget;
        if (forma === "tarjeta" && e.pointerType === "mouse" && el.scrollWidth > el.clientWidth) setCortado(true);
      }}
      onPointerLeave={() => setCortado(false)}
    >
      {pizarra.nombre}
    </span>
  );

  const estrella = !enPapelera && (
    <button
      type="button"
      className={`icono-boton ${pizarra.favorita ? "icono-boton--activo" : ""}`}
      aria-label={pizarra.favorita ? "Quitar de favoritos" : "Añadir a favoritos"}
      title={pizarra.favorita ? "Quitar de favoritos" : "Añadir a favoritos"}
      aria-pressed={pizarra.favorita}
      onClick={() => ejecutar(() => accionFavorita(pizarra.id, !pizarra.favorita))}
    >
      {pizarra.favorita ? <IconStarFilled size={16} /> : <IconStar size={16} stroke={1.75} />}
    </button>
  );

  const menu = (
    <Desplegable etiqueta={`Opciones de «${pizarra.nombre}»`} icono={<IconDots size={16} />}>
      {(cerrar) =>
        enPapelera ? (
          <>
            <button
              className="menu-flotante__item"
              role="menuitem"
              onClick={() => {
                cerrar();
                ejecutar(() => accionRestaurar(pizarra.id));
              }}
            >
              <IconArrowBackUp size={16} stroke={1.75} />
              Restaurar
            </button>
            <div className="menu-flotante__raya" />
            <button
              className="menu-flotante__item menu-flotante__item--peligro"
              role="menuitem"
              onClick={() => {
                cerrar();
                void eliminar();
              }}
            >
              <IconTrashX size={16} stroke={1.75} />
              Eliminar para siempre
            </button>
          </>
        ) : (
          <>
            <button
              className="menu-flotante__item"
              role="menuitem"
              onClick={() => {
                cerrar();
                router.push(enlace);
              }}
            >
              <IconExternalLink size={16} stroke={1.75} />
              Abrir
            </button>
            <button
              className="menu-flotante__item"
              role="menuitem"
              onClick={() => {
                cerrar();
                setRenombrando(true);
              }}
            >
              <IconPencil size={16} stroke={1.75} />
              Cambiar nombre
            </button>
            <button
              className="menu-flotante__item"
              role="menuitem"
              onClick={() => {
                cerrar();
                ejecutar(() => accionFavorita(pizarra.id, !pizarra.favorita));
              }}
            >
              {pizarra.favorita ? <IconStarFilled size={16} /> : <IconStar size={16} stroke={1.75} />}
              {pizarra.favorita ? "Quitar de favoritos" : "Añadir a favoritos"}
            </button>
            <button
              className="menu-flotante__item"
              role="menuitem"
              aria-expanded={moviendo}
              onClick={() => setMoviendo((m) => !m)}
            >
              <IconFolderShare size={16} stroke={1.75} />
              Mover a carpeta
              <IconChevronRight
                size={14}
                style={{ marginLeft: "auto", transform: moviendo ? "rotate(90deg)" : undefined }}
              />
            </button>
            {moviendo &&
              [
                { id: null, nombre: "Sin carpeta", nivel: 0 } as { id: string | null; nombre: string; nivel: number },
                // Plan 28: el árbol de carpetas, cada subcarpeta sangrada bajo su madre
                ...carpetasEnOrden(carpetas).map((f) => ({ id: f.carpeta.id, nombre: f.carpeta.nombre, nivel: f.nivel })),
              ].map((c) => (
                <button
                  key={c.id ?? "ninguna"}
                  className={`menu-flotante__item menu-flotante__item--sub ${
                    c.id === pizarra.carpetaId ? "menu-flotante__item--marcado" : ""
                  }`}
                  style={{ paddingLeft: 36 + c.nivel * 12 }}
                  role="menuitemradio"
                  aria-checked={c.id === pizarra.carpetaId}
                  onClick={() => {
                    cerrar();
                    setMoviendo(false);
                    if (c.id !== pizarra.carpetaId) ejecutar(() => accionMoverPizarra(pizarra.id, c.id));
                  }}
                >
                  {c.nombre}
                </button>
              ))}
            <div className="menu-flotante__raya" />
            <button
              className="menu-flotante__item menu-flotante__item--peligro"
              role="menuitem"
              onClick={() => {
                cerrar();
                ejecutar(() => accionEnviarAPapelera(pizarra.id));
              }}
            >
              <IconTrash size={16} stroke={1.75} />
              Enviar a la papelera
            </button>
          </>
        )
      }
    </Desplegable>
  );

  // Abrir: toda la tarjeta o el nombre de la fila (salvo en la papelera).
  const abrible = (hijos: React.ReactNode, clase?: string) =>
    enPapelera || renombrando ? (
      <div className={clase}>{hijos}</div>
    ) : (
      <Link href={enlace} className={clase} prefetch={false}>
        {hijos}
      </Link>
    );

  if (forma === "fila") {
    return (
      <div className="fila" data-pizarra={pizarra.id}>
        {abrible(
          <>
            <IconChalkboard size={18} stroke={1.75} />
            {nombre}
          </>,
          "fila__nombre",
        )}
        <span className="fila__dato">{carpeta?.nombre ?? "—"}</span>
        <span className="fila__dato">{cuando}</span>
        <span className="fila__botones">
          {estrella}
          {menu}
        </span>
      </div>
    );
  }

  return (
    <article className="tarjeta" data-pizarra={pizarra.id}>
      {abrible(
        sinMiniatura ? (
          <IconPhotoOff size={22} stroke={1.5} aria-label="Sin miniatura todavía" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- la sirve nuestro servidor, sin optimizar
          <img
            src={`/api/pizarras/${pizarra.id}/miniatura?v=${pizarra.version}`}
            alt=""
            loading="lazy"
            onError={() => setSinMiniatura(true)}
            // Si la imagen falló ANTES de que React tomara la página (llega ya
            // pintada del servidor), su `onError` no se entera: se mira al montar.
            ref={(img) => {
              if (img && img.complete && img.naturalWidth === 0) setSinMiniatura(true);
            }}
          />
        ),
        "tarjeta__imagen",
      )}
      <div className="tarjeta__pie">
        <div className="tarjeta__textos">
          {nombre}
          {cortado && !renombrando && (
            <span className="tarjeta__etiqueta" role="tooltip">
              {pizarra.nombre}
            </span>
          )}
          <div className="tarjeta__detalle">
            {carpeta && (
              <>
                <IconFolder size={11} stroke={2} style={{ verticalAlign: "-1px", marginRight: 3 }} />
                {carpeta.nombre} ·{" "}
              </>
            )}
            {cuando}
          </div>
        </div>
        {estrella}
        {menu}
      </div>
    </article>
  );
}
