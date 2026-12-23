/**
 * Medien-Hydration: holt frei lizenzierte Medien per Binomen und schreibt sie mit Attribution in data/species/*.json.
 *   Fotos:  Hauptfoto aus der kuratierten iNaturalist-Artgalerie (taxon_photos); ♂/♀ und Jugendstadien nach Annotation,
 *           Fallback: Wikimedia Commons. Einzelne „beliebte“ Beobachtungen taugen nicht als Hauptfoto (Kurioses, Fernaufnahmen).
 *           Jedes neue Foto vor dem Commit ansehen!
 *   Audio:  Xeno-canto API v3 (Qualität A/B, bevorzugt Deutschland), nur mit XC_KEY (Schlüssel: xeno-canto.org/account).
 * Aufruf: NODE_USE_ENV_PROXY=1 node scripts/hydrate-media.ts [--only DE-AVE-001] [--force]
 * Bearbeitet nur Arten ohne Hauptfoto – die vorhandenen Fotos sind von Hand gesichtet (Ausnahme: --only, --force). Keine Dummy-URLs: Fehlt etwas, bleibt das Feld leer.
 */
import { loadAll, save, getJson, sleep } from "./common.ts";
import type { MediaAsset, Species } from "../lib/types.ts";

/** Commons liefert Vorschaubilder teils als thumb.wikimedia.org mit Tracking-Parametern – auf den stabilen upload-Host normalisieren. */
const commonsUrl = (u: string) => u.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/").replace(/\?utm_[^#]*$/, "");

const LICENSES = "cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa"; // NC: App ist nicht-kommerziell (wie die Xeno-canto-Aufnahmen)
const DE = 7207; // iNaturalist place_id Deutschland
const ANN = { sex: 9, male: 11, female: 10, stage: 1, adult: 2, larva: 6, juvenile: 8, pupa: 4, egg: 7 };
const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : undefined;
const force = args.includes("--force");
const XC_KEY = process.env.XC_KEY;

interface INatPhoto { url: string; license_code: string; attribution: string }
interface INatObs { id: number; photos: INatPhoto[]; place_guess?: string; annotations?: Array<{ controlled_attribute_id: number; controlled_value_id: number }> }

const LIC: Record<string, string> = { cc0: "CC0 1.0", "cc-by": "CC BY 4.0", "cc-by-sa": "CC BY-SA 4.0", "cc-by-nc": "CC BY-NC 4.0", "cc-by-nc-sa": "CC BY-NC-SA 4.0" };

async function inatTaxonId(sci: string): Promise<number | undefined> {
  // Mehr Treffer holen (Fuzzy-Suche rankt exakte Binomen teils weit hinten, z.B. Lynx lynx) und
  // veraltete Synonyme über matched_term auflösen (z.B. Emberiza schoeniclus → Schoeniclus schoeniclus).
  const r = await getJson<{ results: Array<{ id: number; name: string; rank: string; matched_term?: string; is_active?: boolean }> }>(
    `https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(sci)}&rank=species,subspecies&is_active=true&per_page=30`);
  const lc = sci.toLowerCase();
  return (r.results.find((t) => t.name === sci) ?? r.results.find((t) => t.rank === "species" && t.matched_term?.toLowerCase() === lc))?.id;
}

/** Erstes frei lizenziertes Foto der von der Community gepflegten Artgalerie – typische, gut erkennbare Exemplare. */
async function galleryPhoto(taxon: number, caption: string): Promise<MediaAsset | undefined> {
  const r = await getJson<{ results: Array<{ taxon_photos?: Array<{ photo: INatPhoto & { id: number } }> }> }>(`https://api.inaturalist.org/v1/taxa/${taxon}`);
  await sleep(1100);
  const p = r.results[0]?.taxon_photos?.map((x) => x.photo).find((x) => LIC[x.license_code]);
  return p && { url: p.url.replace("/square.", "/large."), thumbnailUrl: p.url.replace("/square.", "/small."), caption, sexOrStage: "habitus",
    license: LIC[p.license_code]!, attribution: `${p.attribution} · iNaturalist Foto ${p.id}`, sourceApi: "inaturalist" };
}

async function inatPhoto(taxon: number, extra: string, caption: string, sexOrStage: MediaAsset["sexOrStage"]): Promise<MediaAsset | undefined> {
  for (const place of [`&place_id=${DE}`, ""]) {
    const r = await getJson<{ results: INatObs[] }>(
      `https://api.inaturalist.org/v1/observations?taxon_id=${taxon}&quality_grade=research&photos=true&photo_license=${LICENSES}` +
      `${place}${extra}&captive=false&order_by=votes&per_page=10`);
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

// Kuratierte Commons-Dateien für Arten, bei denen weder iNat (nur Totfunde / keine CC-Fotos) noch die Suche ein
// brauchbares Foto eines lebenden Tieres liefert. Lizenz/Urheber werden trotzdem live aus der Commons-API gelesen.
const COMMONS_FILES: Record<string, string> = {
  "DE-FIS-021": "File:Stör - Sturgeon.jpg",
  "DE-MAM-004": "File:Sorex coronatus.jpeg",
};

const BAD_COMMONS = /map|area|carte|range|distribution|verbreitung|drawing|illustration|zeichnung|stich|plate|tafel|skull|skelett|skeleton|museum|stuffed|präparat|specimen|dead|fossil|stamp|briefmarke|logo|diagram|cladogram|\.svg|\.tif|aquarium|captive|zoo\b/i;

const BAD_DESC = /\b(dead|totfund|tot\b|corpse|roadkill|road kill|carcass|preserved|mounted|taxiderm|specimen|drawing|illustration|painting|lithograph)/i;

async function commonsPhoto(sci: string, caption: string, curated?: string): Promise<MediaAsset | undefined> {
  await sleep(5000); // Commons drosselt aggressiv (429)
  if (curated) {
    const r = await getJson<{ query?: { pages?: Record<string, { title: string; imageinfo?: Array<{ url: string; thumburl?: string; extmetadata?: Record<string, { value: string }> }> }> } }>(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(curated)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200`);
    const pg = Object.values(r.query?.pages ?? {})[0]; const ii = pg?.imageinfo?.[0]; const md = ii?.extmetadata ?? {};
    const lic = md.LicenseShortName?.value ?? "";
    if (pg && ii && /^(CC0|CC BY(-SA)? \d|Public domain)/i.test(lic))
      return { url: commonsUrl(ii.thumburl ?? ii.url), caption, sexOrStage: "habitus", license: lic,
        attribution: `${(md.Artist?.value ?? "unbekannt").replace(/<[^>]+>/g, "").trim()} · Wikimedia Commons ${pg.title}`, sourceApi: "wikimedia" };
  }
  const r = await getJson<{ query?: { pages?: Record<string, { title: string; imageinfo?: Array<{ url: string; thumburl?: string;
    extmetadata?: Record<string, { value: string }> }> }> } }>(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20` +
    `&gsrsearch=${encodeURIComponent(`"${sci}" filetype:bitmap`)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200`);
  await sleep(1500);
  for (const pg of Object.values(r.query?.pages ?? {})) {
    if (BAD_COMMONS.test(pg.title)) continue; // Karten, Zeichnungen, Präparate etc. – gesucht: lebendes Wildtier
    const ii = pg.imageinfo?.[0]; const md = ii?.extmetadata ?? {};
    const desc = (md.ImageDescription?.value ?? "").replace(/<[^>]+>/g, " ");
    if (BAD_DESC.test(desc) || !(pg.title + " " + desc).toLowerCase().includes(sci.toLowerCase())) continue; // tot / Fehlzuordnung
    const lic = md.LicenseShortName?.value ?? "";
    if (!ii || !/^(CC0|CC BY(-SA)? \d|Public domain)/i.test(lic)) continue;
    const artist = (md.Artist?.value ?? "unbekannt").replace(/<[^>]+>/g, "").trim();
    return { url: commonsUrl(ii.thumburl ?? ii.url), caption, sexOrStage: "habitus", license: lic,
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
    if (only ? s.id !== only : !force && s.media.primaryImage) continue;
    const sci = s.names.scientific, de = s.names.german;
    try {
      const tid = await inatTaxonId(sci); await sleep(1100);
      const m = s.media;
      if (tid) {
        if (force || !m.primaryImage) m.primaryImage = await galleryPhoto(tid, `${de} – Habitus`)
          ?? await inatPhoto(tid, `&term_id=${ANN.stage}&term_value_id=${ANN.adult}`, `${de} – Habitus`, "habitus")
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
      if (!m.primaryImage) m.primaryImage = await commonsPhoto(sci, `${de} – Habitus`, COMMONS_FILES[s.id]);
      if (s.group === "birds" && (force || !s.audio?.songUrl)) { const a = await xenoCanto(s); if (a) s.audio = a; }
      n++;
      console.log(`${m.primaryImage ? "✓" : "✗"} ${s.id} ${sci}  ♂${m.maleImage ? "✓" : "–"} ♀${m.femaleImage ? "✓" : "–"} ` +
        `Stadien:${m.juvenileOrLarvaImages?.length ?? 0} Audio:${s.audio?.songUrl ? "✓" : "–"}`);
    } catch (e) { console.log(`! ${s.id} ${sci}: ${(e as Error).message}`); }
    save(file, list); // nach jeder Art speichern → abbruchsicher
  }
}
console.log(`${n} Arten bearbeitet${XC_KEY ? "" : " (ohne Audio: XC_KEY fehlt)"}`);
