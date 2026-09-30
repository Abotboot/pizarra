import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El botoncito de Next (solo en `npm run dev`) va abajo a la DERECHA: abajo a
  // la izquierda tapaba «Papelera» en la barra lateral del panel.
  devIndicators: { position: "bottom-right" },
  // Para PROBAR en el teléfono por la wifi (con `PIZARRA_RED`, ver lib/origen.ts):
  // Next deja cargar desde esa dirección lo de `npm run dev`
  ...(process.env.PIZARRA_RED ? { allowedDevOrigins: [process.env.PIZARRA_RED] } : {}),
};

export default nextConfig;
