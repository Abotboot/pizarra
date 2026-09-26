import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El botoncito de Next (solo en `npm run dev`) va abajo a la DERECHA: abajo a
  // la izquierda tapaba «Papelera» en la barra lateral del panel.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
