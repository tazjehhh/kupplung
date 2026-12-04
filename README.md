# Naturkabinett // Labor für Artenkenntnis Deutschland

Next.js (App Router) · TypeScript strict · Tailwind 4 · Dexie (IndexedDB) · Framer Motion.

Stand: **Phase 2** (Labor-Komponenten unter `/labor`, Demo mit synthetischen Testdaten). Phase 1: Fundament. Theme-System Herbarium/Nachtlabor, Shell, Datenmodelle (`lib/types.ts`),
IndexedDB-Store inkl. JSON-Backup (`lib/db`), Seed-Struktur `data/species/*.json` (bisher 1 Art als Schema-Beispiel).

`npm run dev` · `npm test` · `npm run typecheck` · `npm run build`

Hinweis: Medien/Audio sind bewusst leer, bis die Hydration-Pipeline (Phase 3) echte, lizenzierte Quellen abruft.
