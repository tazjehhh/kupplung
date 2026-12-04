import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  ["/archiv", "Archiv"], ["/leuchttisch", "Leuchttisch"], ["/baum", "Baum des Lebens"],
  ["/karteikarten", "Karteikarten"], ["/quiz", "Quiz"], ["/tagebuch", "Feld-Tagebuch"],
] as const;

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3">
        <Link href="/" className="leading-none">
          <span className="font-display text-2xl font-semibold text-primary">Naturkabinett</span>
          <span className="mono block text-[0.6rem] tracking-[.2em] text-soft">LABOR FÜR ARTENKENNTNIS DEUTSCHLAND</span>
        </Link>
        <nav aria-label="Hauptnavigation" className="flex flex-1 flex-wrap gap-x-5 gap-y-1 text-sm">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="text-soft hover:text-ink">{label}</Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
