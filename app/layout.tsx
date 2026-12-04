import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/shell/Header";

export const metadata: Metadata = {
  title: "Naturkabinett // Labor für Artenkenntnis Deutschland",
  description: "Artenkenntnis Deutschland lernen, vergleichen und trainieren.",
};

// Setzt das Theme vor dem ersten Paint (kein Aufblitzen).
const themeInit = `try{var t=localStorage.getItem('nk-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'nachtlabor':'herbarium');document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" data-theme="herbarium" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body>
        <Header />
        <main className="mx-auto max-w-7xl px-5 py-10">{children}</main>
        <footer className="mono mx-auto max-w-7xl border-t border-line px-5 py-4 text-[0.65rem] text-soft">
          Quellen &amp; Lizenzen werden pro Art im Archiv-Footer geführt · Rote Liste: BfN
        </footer>
      </body>
    </html>
  );
}
