/** Strukturprüfung aller (oder einer) Artdatei: node scripts/check-data.ts [datei.json] */
import { loadAll } from "./common.ts";
import { validateSpecies } from "../lib/validate.ts";
const only = process.argv[2];
let bad = 0, total = 0; const ids = new Map<string, string>(); const names = new Map<string, string>();
for (const { file, list } of loadAll()) {
  if (only && !file.endsWith(only)) continue;
  for (const s of list) {
    total++; const err = validateSpecies(s);
    if (ids.has(s.id)) err.push(`${s.id}: doppelte ID (auch in ${ids.get(s.id)})`); ids.set(s.id, file);
    if (names.has(s.names.scientific)) err.push(`${s.id}: doppeltes Binomen ${s.names.scientific}`); names.set(s.names.scientific, s.id);
    if (err.length) { bad++; err.forEach((x) => console.log("✗ " + x)); }
  }
}
console.log(`${total} Arten geprüft, ${bad} fehlerhaft`); process.exitCode = bad ? 1 : 0;
