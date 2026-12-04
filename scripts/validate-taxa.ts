/**
 * Gleicht jedes Binomen mit dem GBIF Backbone ab.
 * Aufruf: node scripts/validate-taxa.ts [--write]
 * --write übernimmt GBIF-Schlüssel und markiert taxonomy:"gbif"; Abweichungen werden nur gemeldet, nie still überschrieben.
 */
import { loadAll, save, getJson, sleep } from "./common.ts";

interface Match { usageKey?: number; scientificName?: string; canonicalName?: string; status?: string; matchType?: string;
  rank?: string; kingdom?: string; phylum?: string; class?: string; order?: string; family?: string; genus?: string;
  acceptedUsageKey?: number; species?: string }

const write = process.argv.includes("--write");
const onlyFile = process.argv.find((a) => a.endsWith(".json"));
let problems = 0, ok = 0;
for (const { file, list } of loadAll()) {
  if (onlyFile && !file.endsWith(onlyFile)) continue;
  for (const s of list) {
    const m = await getJson<Match>(`https://api.gbif.org/v1/species/match?strict=true&name=${encodeURIComponent(s.names.scientific)}`);
    await sleep(120);
    const issues: string[] = [];
    if (m.matchType !== "EXACT") issues.push(`Match ${m.matchType ?? "NONE"}`);
    if (m.status && m.status !== "ACCEPTED") issues.push(`Status ${m.status} → akzeptiert: ${m.species ?? "?"}`);
    for (const k of ["family", "order", "class"] as const)
      if (m[k] && m[k] !== s.taxonomy[k]) issues.push(`${k}: Datensatz ${s.taxonomy[k]} ≠ GBIF ${m[k]}`);
    if (issues.length) { problems++; console.log(`✗ ${s.id} ${s.names.scientific}: ${issues.join("; ")}`); }
    else ok++;
    if (write && m.usageKey) s.verification = { ...(s.verification ?? { conservation: "unverified" }),
      taxonomy: issues.length ? "unverified" : "gbif", gbifKey: m.usageKey, gbifAcceptedName: m.species };
  }
  if (write) save(file, list);
}
console.log(`\n${ok} ok, ${problems} mit Hinweisen`);
