import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pizarra",
  description: "Lienzo infinito, privado.",
};

// La pizarra ocupa la ventana entera: sin zoom de doble toque en móvil, que
// pelearía con el zoom del propio lienzo.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Chrome del iPhone le pone su marca (`__gcrremoteframetoken`) antes de que React
    // arranque: no es nuestra, que no avise (2026-09-30). Solo vale para ESTA etiqueta
    <html lang="es" className="h-full antialiased" suppressHydrationWarning>
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
