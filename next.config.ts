import type { NextConfig } from "next";

const nombreDelEnlace = (() => {
  try {
    return process.env.PIZARRA_ENLACE ? new URL(process.env.PIZARRA_ENLACE).hostname : "";
  } catch {
    return "";
  }
})();
const origenesDeDesarrollo = [process.env.PIZARRA_RED?.trim(), nombreDelEnlace].filter((o): o is string => !!o);

const nextConfig: NextConfig = {
  // El botoncito de Next (solo en `npm run dev`) va abajo a la DERECHA: abajo a
  // la izquierda tapaba «Papelera» en la barra lateral del panel.
  devIndicators: { position: "bottom-right" },
  // Next deja cargar lo de `npm run dev` desde la dirección de `PIZARRA_RED` y desde el
  // nombre del enlace con candado, `PIZARRA_ENLACE` (ver lib/origen.ts)
  ...(origenesDeDesarrollo.length ? { allowedDevOrigins: origenesDeDesarrollo } : {}),
};

export default nextConfig;
