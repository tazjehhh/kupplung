import { GROUPS, type GroupId } from "@/lib/types";
import { ALL_SPECIES, countByGroup } from "@/lib/species";

export default function Home() {
  const counts = countByGroup(ALL_SPECIES);
  const total = Object.values(GROUPS).reduce((a, g) => a + g.target, 0);
  return (
    <div className="space-y-10">
      <section>
        <span className="stamp">Phase 1 · Fundament</span>
        <h1 className="font-display mt-4 text-4xl font-semibold text-primary md:text-5xl">Naturkabinett</h1>
        <p className="mt-3 max-w-2xl text-soft">
          Zwischen Wunderkammer und Biolabor: {total} Arten Deutschlands erforschen, vergleichen und sicher bestimmen lernen.
        </p>
      </section>
      <section aria-label="Organismengruppen" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(GROUPS) as GroupId[]).map((g) => (
          <article key={g} className="card p-4">
            <h2 className="font-display text-2xl text-primary">{GROUPS[g].label}</h2>
            <p className="latin text-soft">{GROUPS[g].latin}</p>
            <p className="mono mt-3 text-xs text-accent">{counts[g]} / {GROUPS[g].target} dokumentiert</p>
            <div className="mt-2 h-1 bg-line"><div className="h-full bg-accent" style={{ width: `${(counts[g] / GROUPS[g].target) * 100}%` }} /></div>
          </article>
        ))}
      </section>
    </div>
  );
}
