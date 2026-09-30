import type { Metadata } from "next";
import Link from "next/link";
import "../(panel)/panel.css";
import "./creditos.css";

/**
 * «Créditos» (Plan 13): lo que la Pizarra usa hecho por otros y su licencia.
 * La enlaza el panel de iconos (Phosphor pide el aviso de su licencia MIT).
 * El texto entero de cada licencia, en THIRD-PARTY-NOTICES.md (raíz del repo)
 * y junto a cada fuente (public/fonts/Pizarra/<Fuente>/LICENSE).
 */

export const metadata: Metadata = { title: "Créditos · Pizarra" };

type Obra = { nombre: string; para: string; licencia: string; autor: string; enlace: string };

const PIEZAS: Obra[] = [
  {
    nombre: "Excalidraw 0.18.1",
    para: "El lienzo: dibujar, mover, deshacer, exportar (con cambios propios)",
    licencia: "MIT",
    autor: "Excalidraw",
    enlace: "https://github.com/excalidraw/excalidraw",
  },
  {
    nombre: "Phosphor Icons 2.1.1",
    para: "Los iconos de «Más elementos» (sin los logos de marcas)",
    licencia: "MIT",
    autor: "Phosphor Icons",
    enlace: "https://github.com/phosphor-icons/core",
  },
  {
    nombre: "Tabler Icons",
    para: "Algunos iconos de los botones",
    licencia: "MIT",
    autor: "Paweł Kuna",
    enlace: "https://github.com/tabler/tabler-icons",
  },
  {
    nombre: "TipTap 3",
    para: "Escribir texto con formato y los «Apuntes»",
    licencia: "MIT",
    autor: "überdosis",
    enlace: "https://github.com/ueberdosis/tiptap",
  },
  {
    nombre: "pdf.js 6.3",
    para: "La portada de los PDF adjuntos",
    licencia: "Apache 2.0",
    autor: "Mozilla",
    enlace: "https://github.com/mozilla/pdf.js",
  },
  {
    nombre: "React y Next.js",
    para: "La web",
    licencia: "MIT",
    autor: "Meta y Vercel",
    enlace: "https://github.com/vercel/next.js",
  },
];

const FUENTES_OFL = [
  "Roboto",
  "Open Sans",
  "Noto Sans",
  "IBM Plex Sans",
  "PT Sans",
  "PT Sans Narrow",
  "Roboto Condensed",
  "Inter",
  "Montserrat",
  "PT Serif",
  "Noto Serif",
  "EB Garamond",
  "IBM Plex Serif",
  "Abril Fatface",
  "Bangers",
  "Titan One",
  "Fredoka",
  "Graduate",
  "Gravitas One",
  "Rammetto One",
  "Nixie One",
  "Caveat",
  "Roboto Mono",
  "IBM Plex Mono",
  // Plan 19: las de las plantillas
  "Archivo",
  "Archivo Black",
  "Courier Prime",
];
const FUENTES_APACHE = ["Permanent Marker", "Roboto Slab"];

export default function Creditos() {
  return (
    <div className="panel creditos">
      <main className="creditos__caja">
        <Link href="/" className="creditos__volver">
          ← Mis pizarras
        </Link>
        <h1>Créditos</h1>
        <p className="creditos__intro">
          La Pizarra está hecha sobre piezas de código abierto. Gracias a quienes las hacen. Cada una con su licencia:
        </p>
        <ul className="creditos__lista">
          {PIEZAS.map((p) => (
            <li key={p.nombre}>
              <div className="creditos__fila">
                <a href={p.enlace} target="_blank" rel="noopener noreferrer">
                  {p.nombre}
                </a>
                <span className="creditos__licencia">{p.licencia}</span>
              </div>
              <div className="creditos__para">
                {p.para} · © {p.autor}
              </div>
            </li>
          ))}
        </ul>
        <h2>Fuentes</h2>
        <p className="creditos__para">
          Las fuentes de Excalidraw (Excalifont, Virgil, Nunito, Lilita One, Comic Shanns, Liberation Sans, Cascadia,
          Assistant y Xiaolai) vienen con él, con sus licencias.
          Las 26 añadidas se sirven desde la propia Pizarra, cada una con su licencia al lado:
        </p>
        <p>
          <span className="creditos__licencia">SIL Open Font License 1.1</span> {FUENTES_OFL.join(", ")}.
        </p>
        <p>
          <span className="creditos__licencia">Apache 2.0</span> {FUENTES_APACHE.join(" y ")}.
        </p>
        <p className="creditos__para">
          El texto completo de cada licencia está en el archivo THIRD-PARTY-NOTICES.md del proyecto.
        </p>
      </main>
    </div>
  );
}
