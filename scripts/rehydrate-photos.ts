/**
 * Ersetzt Fotos einer Artdatei durch die meistfavorisierten iNaturalist-Beobachtungen Europas (meist nah und scharf),
 * statt beliebiger Research-Grade-Funde aus Deutschland (oft weit entfernt oder verdeckt).
 * Aufruf: NODE_USE_ENV_PROXY=1 node scripts/rehydrate-photos.ts [--file birds.json] [--only DE-AVE-001,…] [--skip …] [DE-AVE-001:primary=2 …]
 * Ein Argument ID:slot=n nimmt für diesen Slot (primary/male/female) den n-ten Treffer statt des ersten – zum Austausch einzelner Fotos.
 */
import { loadAll, save, getJson, sleep } from "./common.ts";
import type { MediaAsset } from "../lib/types.ts";

const EUROPE = 97391, LICENSES = "cc0,cc-by,cc-by-sa";
const LIC: Record<string, string> = { cc0: "CC0 1.0", "cc-by": "CC BY 4.0", "cc-by-sa": "CC BY-SA 4.0" };
const args = process.argv.slice(2);
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const file = opt("--file") ?? "birds.json";
const only = opt("--only")?.split(",");
const skip = new Set(opt("--skip")?.split(",") ?? []);
const nth = new Map(args.filter((a) => a.includes("=")).map((a) => a.split("=") as [string, string]).map(([k, v]) => [k, +v]));

interface Obs { id: number; photos: Array<{ url: string; license_code: string; attribution: string }>; annotations?: Array<{ controlled_attribute_id: number; controlled_value_id: number }> }

async function taxonId(sci: string) {
  const t = await getJson<{ results: Array<{ id: number; name: string }> }>(`https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(sci)}&rank=species&per_page=10`);
  await sleep(1100);
  return t.results.find((x) => x.name === sci)?.id;
}

/** n-tes brauchbares Foto (lebend, freie Lizenz, noch nicht verwendet) nach Favoriten sortiert. */
async function best(o: { taxon: number; extra: string; caption: string; sexOrStage: MediaAsset["sexOrStage"]; used: Set<string>; n: number }): Promise<MediaAsset | undefined> {
  const r = await getJson<{ results: Obs[] }>(`https://api.inaturalist.org/v1/observations?taxon_id=${o.taxon}&quality_grade=research&photos=true` +
    `&photo_license=${LICENSES}&place_id=${EUROPE}&captive=false&order_by=votes&per_page=15${o.extra}`);
  await sleep(1100); // iNaturalist: ~1 Anfrage/s
  let k = 0;
  for (const ob of r.results) {
    if (ob.annotations?.some((a) => a.controlled_attribute_id === 17 && a.controlled_value_id === 19)) continue; // Totfund
    const p = ob.photos[0]; if (!p || !LIC[p.license_code] || o.used.has(p.url)) continue;
    if (k++ < o.n) continue;
    o.used.add(p.url);
    return { url: p.url.replace("/square.", "/large."), thumbnailUrl: p.url.replace("/square.", "/small."), caption: o.caption, sexOrStage: o.sexOrStage,
      license: LIC[p.license_code]!, attribution: `${p.attribution} · iNaturalist Beob. ${ob.id}`, sourceApi: "inaturalist" };
  }
  return undefined;
}

type Slot = "primary" | "male" | "female";
for (const { file: path, list } of loadAll()) {
  if (!path.endsWith(file)) continue;
  for (const s of list) {
    if ((only && !only.includes(s.id)) || skip.has(s.id)) continue;
    const taxon = await taxonId(s.names.scientific);
    if (!taxon) { console.log(`– ${s.id} ${s.names.scientific}: Taxon nicht gefunden`); continue; }
    const used = new Set<string>(), g = s.names.german, m = s.media;
    const slots: Array<[Slot, string, string, MediaAsset["sexOrStage"]]> = [["primary", "", `${g} – Habitus`, "habitus"]];
    if (m.maleImage) slots.push(["male", "&term_id=9&term_value_id=11", `${g} ♂`, "male"]);
    if (m.femaleImage) slots.push(["female", "&term_id=9&term_value_id=10", `${g} ♀`, "female"]);
    for (const [slot, extra, caption, sexOrStage] of slots) {
      const base = { taxon, caption, sexOrStage, used, n: nth.get(`${s.id}:${slot}`) ?? 0 };
      // Habitus: bevorzugt als adult annotiert, damit kein Jungtier als Normalbild erscheint.
      const a = (slot === "primary" ? await best({ ...base, extra: "&term_id=1&term_value_id=2" }) : undefined) ?? await best({ ...base, extra });
      if (a) m[`${slot}Image`] = a; else console.log(`– ${s.id} ${g} ${slot}: nichts gefunden, bleibt`);
    }
    console.log(`✓ ${s.id} ${g}`);
  }
  save(path, list);
}
