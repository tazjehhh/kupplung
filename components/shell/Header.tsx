"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  ["/archiv", "Arten"], ["/karteikarten", "Lernen"], ["/quiz", "Quiz"], ["/leuchttisch", "Vergleichen"],
  ["/labor", "Labor"], ["/baum", "Stammbaum"], ["/tagebuch", "Tagebuch"],
] as const;
const TABS = [["/", "Start", "⌂"], ["/archiv", "Arten", "🔎"], ["/karteikarten", "Lernen", "🗂"], ["/quiz", "Quiz", "❓"], ["/tagebuch", "Notizen", "✎"]] as const;

/** Desktop: Kopfleiste mit Navigation. Mobil: schlanker Kopf + Tab-Leiste unten (Daumen-Navigation). */
export function Header() {
  const path = usePathname();
  const cur = (h: string) => ((h === "/" ? path === "/" : path.startsWith(h)) ? "page" : undefined);
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-x-8 px-4 py-2 md:px-5 md:py-3">
          <Link href="/" className="min-w-0 flex-1 leading-none md:flex-none">
            <span className="font-display text-2xl font-semibold text-primary">Naturkabinett</span>
            <span className="mono block truncate text-[0.55rem] tracking-[.18em] text-soft md:text-[0.6rem] md:tracking-[.2em]">LABOR FÜR ARTENKENNTNIS DEUTSCHLAND</span>
          </Link>
          <nav aria-label="Hauptnavigation" className="hidden flex-1 gap-x-5 text-sm md:flex">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} aria-current={cur(href)} className="py-2 text-soft hover:text-ink aria-[current]:text-ink">{label}</Link>))}
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <nav aria-label="Hauptnavigation (mobil)"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map(([href, label, icon]) => (
          <Link key={href} href={href} aria-current={cur(href)}
            className="flex min-h-14 flex-col items-center justify-center text-xs text-soft aria-[current]:font-semibold aria-[current]:text-accent">
            <span className="text-lg leading-none" aria-hidden>{icon}</span>{label}</Link>))}
      </nav>
    </>
  );
}
