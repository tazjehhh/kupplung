import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/archivo/standard-italic.css";
import "./globals.css";
import { PwaRegister } from "@/components/shell/PwaRegister";
import { BASE } from "@/lib/media";
import { Header } from "@/components/shell/Header";

export const metadata: Metadata = {
  title: "Naturkabinett – Artenkenntnis Deutschland",
  description: "Artenkenntnis Deutschland lernen, vergleichen und trainieren.",
  manifest: `${BASE}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: "Naturkabinett", statusBarStyle: "default" },
  icons: { icon: `${BASE}/icon.svg`, apple: `${BASE}/icon-180.png` },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#EEF1F3" }, { media: "(prefers-color-scheme: dark)", color: "#101315" }] };

// Setzt das Theme vor dem ersten Paint (kein Aufblitzen).
const themeInit = `try{var t=localStorage.getItem('nk-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'nachtlabor':'herbarium');document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" data-theme="herbarium" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body>
        <Header />
        <PwaRegister />
        <main className="mx-auto max-w-7xl px-4 py-3 pb-24 md:px-5 md:py-10 md:pb-10">{children}</main>
        <footer className="mono mx-auto max-w-7xl border-t border-line px-5 py-4 text-xs text-soft">
          Fotos: iNaturalist &amp; Wikimedia Commons · Stimmen: xeno-canto · Urheber und Lizenzen unten auf jeder Artseite
        </footer>
      </body>
    </html>
  );
}
