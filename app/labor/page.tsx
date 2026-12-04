"use client";
import { useEffect, useMemo, useState } from "react";
import { Binocular } from "@/components/lab/Binocular";
import { ScaleComparison } from "@/components/lab/ScaleComparison";
import { GermanyMap, type RegionId } from "@/components/lab/GermanyMap";
import { PhenologyWheel } from "@/components/lab/PhenologyWheel";
import { SplitSlider } from "@/components/lab/SplitSlider";
import { SpectrogramPlayer } from "@/components/lab/SpectrogramPlayer";
import { BirdPlate, PlantPlate, InsectPlate, FishPlate, HerpPlate, MolluscPlate } from "@/components/illustrations/Plates";
import { LifeCycle, CYCLES, type CycleId } from "@/components/illustrations/LifeCycle";
import type { Hotspot } from "@/lib/types";

/** Synthetisches Testbild – KEIN Artenfoto, nur zur Funktionsprüfung der Lupe. */
const specimen = (c1: string, c2: string) => "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='600' height='400' fill='${c2}'/>` +
  Array.from({ length: 60 }, (_, i) => `<circle cx='${(i * 97) % 600}' cy='${(i * 53) % 400}' r='${4 + (i % 7) * 3}' fill='${c1}' opacity='.5'/>`).join("") +
  `<text x='20' y='380' font-size='14' fill='${c1}'>TESTBILD</text></svg>`);

/** Synthetischer Testton (Gesangs-ähnliche Chirps), als WAV-Blob. */
function testWav(): string {
  const sr = 22050, dur = 4, n = sr * dur, buf = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o: number, s: string) => [...s].forEach((c, i) => buf.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); buf.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); buf.setUint32(16, 16, true); buf.setUint16(20, 1, true);
  buf.setUint16(22, 1, true); buf.setUint32(24, sr, true); buf.setUint32(28, sr * 2, true); buf.setUint16(32, 2, true); buf.setUint16(34, 16, true);
  w(36, "data"); buf.setUint32(40, n * 2, true);
  let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, k = t % 0.5, on = k < 0.2;
    const f = 2500 + 3500 * (k / 0.2); ph += (2 * Math.PI * f) / sr;
    buf.setInt16(44 + i * 2, on ? Math.sin(ph) * Math.sin((Math.PI * k) / 0.2) * 12000 : 0, true); }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

const PINS: Hotspot[] = [
  { xPercent: 30, yPercent: 40, label: "Beispiel-Merkmal A", traitExplanation: "Demo-Pin: hier erscheint später die Merkmalserklärung." },
  { xPercent: 68, yPercent: 62, label: "Beispiel-Merkmal B", traitExplanation: "Pins werden pro Art aus den Hotspots der Detailbilder gespeist." },
];

export default function Labor() {
  const [wav, setWav] = useState<string | null>(null);
  useEffect(() => { const u = testWav(); setWav(u); return () => URL.revokeObjectURL(u); }, []);
  const imgs = useMemo(() => [specimen("#1C382E", "#E9DFC9"), specimen("#A67C37", "#DCE8E2")], []);
  const [regions, setRegions] = useState<RegionId[]>(["mittelgebirge", "tiefland"]);
  const [cycle, setCycle] = useState<CycleId>("holometabol");
  return (
    <div className="space-y-12">
      <header><span className="stamp">Phase 2 · Labor-Komponenten</span>
        <h1 className="font-display mt-3 text-3xl text-primary md:text-4xl">Labor-Werkbank</h1>
        <p className="mt-2 max-w-2xl text-sm text-soft">Funktionsprüfung mit synthetischen Testdaten (Testbild, Testton) – keine echten Artenmedien. Diese gibt es ab Phase 3.</p></header>
      <section className="grid gap-6 lg:grid-cols-2">
        <div><h2 className="font-display mb-2 text-2xl">Digitales Binokular</h2><Binocular src={imgs[0]!} alt="Testbild" hotspots={PINS} /></div>
        <div><h2 className="font-display mb-2 text-2xl">♂ / ♀ Split-Slider</h2>
          <SplitSlider left={/* eslint-disable-next-line @next/next/no-img-element */<img src={imgs[0]} alt="Testbild ♂" className="h-full w-full object-cover" />}
            right={/* eslint-disable-next-line @next/next/no-img-element */<img src={imgs[1]} alt="Testbild ♀" className="h-full w-full object-cover" />} /></div>
      </section>
      <section><h2 className="font-display mb-2 text-2xl">Größenvergleich</h2>
        <div className="card p-2"><ScaleComparison speciesCm={14} reference="hand" label="Beispielart (Testwert)" /></div>
        <div className="card mt-3 p-2"><ScaleComparison speciesCm={1.2} reference="coin" label="Beispielart (Testwert)" /></div></section>
      <section className="grid gap-6 md:grid-cols-2">
        <div><h2 className="font-display mb-2 text-2xl">Verbreitungskarte</h2>
          <div className="flex flex-wrap gap-4"><GermanyMap regions={regions} />
            <div className="mono flex flex-col text-xs">{(["nordsee", "ostsee", "tiefland", "mittelgebirge", "alpen"] as RegionId[]).map((r) => (
              <label key={r} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={regions.includes(r)} onChange={() => setRegions((x) => x.includes(r) ? x.filter((y) => y !== r) : [...x, r])} /> {r}</label>))}</div></div></div>
        <div><h2 className="font-display mb-2 text-2xl">Phänologie-Jahresuhr</h2><PhenologyWheel months={[11, 12, 1, 5, 6, 7]} label="Flugzeit" /></div>
      </section>
      <section><h2 className="font-display mb-2 text-2xl">Bioakustik-Labor</h2>
        {wav && <SpectrogramPlayer src={wav} label="Testton" mnemonic="Testsignal: aufsteigende Chirps" />}</section>
      <section><h2 className="font-display mb-2 text-2xl">Anatomie-Tafeln</h2>
        <div className="grid gap-4 md:grid-cols-2"><BirdPlate /><PlantPlate /><InsectPlate /><FishPlate /><HerpPlate /><MolluscPlate /></div></section>
      <section><h2 className="font-display mb-2 text-2xl">Lebenszyklen</h2>
        <select value={cycle} onChange={(e) => setCycle(e.target.value as CycleId)} className="mono mb-2 min-h-11 border border-line bg-surface px-2 text-xs" aria-label="Zyklus">
          {(Object.keys(CYCLES) as CycleId[]).map((c) => <option key={c} value={c}>{CYCLES[c].title}</option>)}</select>
        <div className="max-w-lg"><LifeCycle id={cycle} /></div></section>
    </div>
  );
}
