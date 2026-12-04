/**
 * Medien-Hydration: holt frei lizenzierte Medien per Binomen und schreibt sie mit Attribution in data/species/*.json.
 *   Fotos:  iNaturalist (Research Grade, CC0/CC BY/CC BY-SA, bevorzugt Deutschland) mit Annotationen
 *           Geschlecht (♂/♀) und Lebensstadium (Larve/Juvenil) – Fallback: Wikimedia Commons.
 *   Audio:  Xeno-canto API v3 (Qualität A/B, bevorzugt Deutschland), nur mit XC_KEY (Schlüssel: xeno-canto.org/account).
 * Aufruf: NODE_USE_ENV_PROXY=1 node scripts/hydrate-media.ts [--only DE-AVE-001] [--force]
 * Bereits gefüllte Felder bleiben erhalten (außer --force). Keine Dummy-URLs: Fehlt etwas, bleibt das Feld leer.
 */
import { loadAll, save, getJson, sleep } from "./common.ts";
import type { MediaAsset, Species } from "../lib/types.ts";

const LICENSES = "cc0,cc-by,cc-by-sa";
const DE = 7207; // iNaturalist place_id Deutschland
const ANN = { sex: 9, male: 11, female: 10, stage: 1, adult: 2, larva: 6, juvenile: 8, pupa: 4, egg: 7 };
const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : undefined;
const force = args.includes("--force");
const XC_KEY = process.env.XC_KEY;

interface INatPhoto { url: string; license_code: string; attribution: string }
interface INatObs { id: number; photos: INatPhoto[]; place_guess?: string; annotations?: Array<{ controlled_attribute_id: number; controlled_value_id: number }> }

const LIC: Record<string, string> = { cc0: "CC0 1.0", "cc-by": "CC BY 4.0", "cc-by-sa": "CC BY-SA 4.0" };

async function inatTaxonId(sci: string): Promise<number | undefined> {
  const r = await getJson<{ results: Array<{ id: number; name: string; rank: string }> }>(
    `https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(sci)}&rank=species,subspecies&per_page=5`);
  return r.results.find((t) => t.name === sci)?.id;
}

async function inatPhoto(taxon: number, extra: string, caption: string, sexOrStage: MediaAsset["sexOrStage"]): Promise<MediaAsset | undefined> {
  for (const place of [`&place_id=${DE}`, ""]) {
    const r = await getJson<{ results: INatObs[] }>(
      `https://api.inaturalist.org/v1/observations?taxon_id=${taxon}&quality_grade=research&photos=true&photo_license=${LICENSES}` +
      `${place}${extra}&captive=false&without_term_id=17&without_term_value_id=19&order_by=votes&per_page=5`);
    await sleep(1100); // iNaturalist: ~1 Anfrage/s
    for (const o of r.results) {
      if (o.annotations?.some((a) => a.controlled_attribute_id === 17 && a.controlled_value_id === 19)) continue; // tot gefunden
      const p = o.photos.find((x) => LIC[x.license_code]);
      if (p) return { url: p.url.replace("/square.", "/large."), thumbnailUrl: p.url.replace("/square.", "/small."),
        caption, sexOrStage, license: LIC[p.license_code]!, attribution: `${p.attribution} · iNaturalist Beob. ${o.id}`, sourceApi: "inaturalist" };
    }
  }
  return undefined;
}

async function commonsPhoto(sci: string, caption: string): Promise<MediaAsset | undefined> {
  const r = await getJson<{ query?: { pages?: Record<string, { title: string; imageinfo?: Array<{ url: string; thumburl?: string;
    extmetadata?: Record<string, { value: string }> }> }> } }>(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=5` +
    `&gsrsearch=${encodeURIComponent(`"${sci}" filetype:bitmap`)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200`);
  await sleep(1500);
  for (const pg of Object.values(r.query?.pages ?? {})) {
    const ii = pg.imageinfo?.[0]; const md = ii?.extmetadata ?? {};
    const lic = md.LicenseShortName?.value ?? "";
    if (!ii || !/^(CC0|CC BY(-SA)? \d|Public domain)/i.test(lic)) continue;
    const artist = (md.Artist?.value ?? "unbekannt").replace(/<[^>]+>/g, "").trim();
    return { url: ii.thumburl ?? ii.url, caption, sexOrStage: "habitus", license: lic,
      attribution: `${artist} · Wikimedia Commons ${pg.title}`, sourceApi: "wikimedia" };
  }
  return undefined;
}

async function xenoCanto(s: Species): Promise<Species["audio"] | undefined> {
  if (!XC_KEY) return undefined;
  const q = `gen:${s.taxonomy.genus} sp:${s.taxonomy.species}`;
  for (const extra of [" cnt:germany q:A", " q:A", " q:B", ""]) {
    const r = await getJson<{ recordings: Array<{ id: string; file: string; rec: string; lic: string; type: string; cnt: string; q: string }> }>(
      `https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(q + extra)}&key=${XC_KEY}&per_page=50`);
    await sleep(1000);
    const song = r.recordings.find((x) => /song/i.test(x.type));
    const call = r.recordings.find((x) => /call/i.test(x.type) && !/song/i.test(x.type));
    const pick = song ?? call;
    if (pick) return { ...(s.audio ?? { acousticDescription: "" }),
      songUrl: pick.file, songCredit: `XC${pick.id} · ${pick.rec} · ${pick.cnt} · Qualität ${pick.q} · Lizenz ${pick.lic}`,
      callUrl: call && call !== pick ? call.file : s.audio?.callUrl };
  }
  return undefined;
}

let n = 0;
for (const { file, list } of loadAll()) {
  for (const s of list) {
    if (only && s.id !== only) continue;
    const sci = s.names.scientific, de = s.names.german;
    try {
      const tid = await inatTaxonId(sci); await sleep(1100);
      const m = s.media;
      if (tid) {
        if (force || !m.primaryImage) m.primaryImage = await inatPhoto(tid, `&term_id=${ANN.stage}&term_value_id=${ANN.adult}`, `${de} – Habitus`, "habitus")
          ?? await inatPhoto(tid, "", `${de} – Habitus`, "habitus");
        if (s.identification.sexualDimorphism.hasDimorphism) {
          if (force || !m.maleImage) m.maleImage = await inatPhoto(tid, `&term_id=${ANN.sex}&term_value_id=${ANN.male}`, `${de} ♂`, "male");
          if (force || !m.femaleImage) m.femaleImage = await inatPhoto(tid, `&term_id=${ANN.sex}&term_value_id=${ANN.female}`, `${de} ♀`, "female");
        }
        if (s.identification.developmentalStages.hasDistinctStages && (force || !m.juvenileOrLarvaImages?.length)) {
          const imgs = [] as MediaAsset[];
          for (const [v, lbl, st] of [[ANN.larva, "Larve", "larva"], [ANN.juvenile, "Jugendstadium", "juvenile"]] as const) {
            const p = await inatPhoto(tid, `&term_id=${ANN.stage}&term_value_id=${v}`, `${de} – ${lbl}`, st); if (p) imgs.push(p);
          }
          if (imgs.length) m.juvenileOrLarvaImages = imgs;
        }
      }
      if (!m.primaryImage) m.primaryImage = await commonsPhoto(sci, `${de} – Habitus`);
      if (s.group === "birds" && (force || !s.audio?.songUrl)) { const a = await xenoCanto(s); if (a) s.audio = a; }
      n++;
      console.log(`${m.primaryImage ? "✓" : "✗"} ${s.id} ${sci}  ♂${m.maleImage ? "✓" : "–"} ♀${m.femaleImage ? "✓" : "–"} ` +
        `Stadien:${m.juvenileOrLarvaImages?.length ?? 0} Audio:${s.audio?.songUrl ? "✓" : "–"}`);
    } catch (e) { console.log(`! ${s.id} ${sci}: ${(e as Error).message}`); }
    save(file, list); // nach jeder Art speichern → abbruchsicher
  }
}
console.log(`${n} Arten bearbeitet${XC_KEY ? "" : " (ohne Audio: XC_KEY fehlt)"}`);
