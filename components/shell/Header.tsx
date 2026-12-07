"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { BookOpen, Search, Bookmark } from "lucide-react";
import { TABS } from "@/lib/routes";

const ICON = { "/": BookOpen, "/arten/": Search, "/meins/": Bookmark } as const;

/** Desktop: Kopfleiste mit Navigation. Mobil: schlanker Kopf + Tab-Leiste unten (Daumen-Navigation). */
export function Header() {
  const path = usePathname();
  /* Welcher Tab gehört zur aktuellen Seite? (Steckbriefe → Arten, Vergleichen/Werkstatt → Meins) */
  const tab = /^\/(arten|art)(\/|$)/.test(path) ? "/arten/" : /^\/(meins|vergleichen|werkstatt)(\/|$)/.test(path) ? "/meins/" : "/";
  const cur = (h: string) => (h === tab ? "page" : undefined);
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-x-8 px-4 py-2 md:px-5 md:py-3">
          <Link href="/" className="min-w-0 flex-1 leading-none md:flex-none">
            <span className="font-display text-2xl font-medium text-primary">Naturkabinett</span>
            <span className="block truncate text-xs text-soft">Artenkenntnis für Deutschland</span>
          </Link>
          <nav aria-label="Hauptnavigation" className="hidden flex-1 gap-x-5 text-sm md:flex">
            {TABS.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={cur(href)} className="py-2 text-soft hover:text-ink aria-[current]:text-ink">{label}</Link>))}
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <nav aria-label="Hauptnavigation (mobil)"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map(({ href, label }) => { const Icon = ICON[href]; return (
          <Link key={href} href={href} aria-current={cur(href)}
            className="flex min-h-14 flex-col items-center justify-center text-xs text-soft gap-1 transition-colors aria-[current]:text-accent">
            <Icon size={20} strokeWidth={1.5} aria-hidden />{label}</Link>); })}
      </nav>
    </>
  );
}
