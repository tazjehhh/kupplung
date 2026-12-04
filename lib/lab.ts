/** Reine Logik für die Labor-Komponenten (ohne DOM, testbar). */

export const SCALE_REFS = {
  coin: { label: "1-Euro-Münze", cm: 2.325 },
  matchstick: { label: "Streichholz", cm: 4.8 },
  hand: { label: "Menschliche Hand", cm: 18 },
  foot: { label: "Fuß (Schuhgr. 42)", cm: 27 },
  human: { label: "Mensch", cm: 175 },
} as const;
export type ScaleRef = keyof typeof SCALE_REFS;

/** Pixel-Breiten von Art und Referenz bei gemeinsamem Maßstab (größeres Objekt füllt maxPx). */
export function scaleLayout(speciesCm: number, ref: ScaleRef, maxPx: number) {
  const refCm = SCALE_REFS[ref].cm;
  const pxPerCm = maxPx / Math.max(speciesCm, refCm);
  return { pxPerCm, speciesPx: speciesCm * pxPerCm, refPx: refCm * pxPerCm };
}

/** Wählt Skalenabstand (cm), sodass 5–12 Teilstriche entstehen. */
export function tickStepCm(totalCm: number): number {
  for (const s of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]) if (totalCm / s <= 12) return s;
  return 100;
}

/** Zusammenhängende Monatsfolgen (1–12, zyklisch) → [start, länge]. */
export function monthRuns(months: number[]): Array<[number, number]> {
  const set = new Set(months.filter((m) => m >= 1 && m <= 12));
  if (set.size === 0) return [];
  if (set.size === 12) return [[1, 12]];
  let start = 1; while (set.has(start)) start++;           // erster Nicht-Monat
  const runs: Array<[number, number]> = []; let cur: [number, number] | null = null;
  for (let i = 1; i <= 12; i++) {
    const m = ((start - 1 + i) % 12) + 1;
    if (set.has(m)) { if (cur) cur[1]++; else { cur = [m, 1]; runs.push(cur); } } else cur = null;
  }
  return runs;
}

export function arcPath(cx: number, cy: number, r0: number, r1: number, startMonth: number, len: number): string {
  const a0 = ((startMonth - 1) / 12) * 2 * Math.PI - Math.PI / 2;
  const a1 = a0 + (len / 12) * 2 * Math.PI - 1e-4;
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  const large = len > 6 ? 1 : 0;
  return `M ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** In-place Radix-2-FFT. */
export function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b]! * cr - im[b]! * ci, ti = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - tr; im[b] = im[a]! - ti; re[a] = re[a]! + tr; im[a] = im[a]! + ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/** Magnituden in dB (normiert auf 0…1) je Zeitframe; Hann-Fenster. */
export function spectrogram(samples: Float32Array, fftSize = 1024, hop = 512, floorDb = -90): Float32Array[] {
  const frames: Float32Array[] = [];
  const win = new Float32Array(fftSize).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1)));
  for (let s = 0; s + fftSize <= samples.length; s += hop) {
    const re = new Float32Array(fftSize), im = new Float32Array(fftSize);
    for (let i = 0; i < fftSize; i++) re[i] = samples[s + i]! * win[i]!;
    fft(re, im);
    const out = new Float32Array(fftSize / 2);
    for (let k = 0; k < out.length; k++) {
      const db = 20 * Math.log10(Math.hypot(re[k]!, im[k]!) / fftSize * 2 + 1e-12);
      out[k] = Math.min(1, Math.max(0, (db - floorDb) / -floorDb));
    }
    frames.push(out);
  }
  return frames;
}

export function binToKhz(bin: number, fftSize: number, sampleRate: number) { return (bin * sampleRate) / fftSize / 1000; }
