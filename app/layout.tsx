import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const anton = localFont({ src: "./fonts/Anton-400.woff2", variable: "--font-anton", display: "swap", weight: "400" });
const grotesk = localFont({ src: "./fonts/SpaceGrotesk-var.ttf", variable: "--font-grotesk", display: "swap", weight: "300 700" });

export const metadata: Metadata = {
  title: "HEAT CHECK · Si no está READY, no estás ready.",
  description: "La tira termocrómica que se pone READY cuando has calentado. Pack de 4 zonas + rutina de 8 minutos para tu deporte.",
  openGraph: { title: "HEAT CHECK", description: "Si no está READY, no estás ready.", locale: "es_ES", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0D0D0D", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${anton.variable} ${grotesk.variable}`}>
      <body>{children}</body>
    </html>
  );
}
