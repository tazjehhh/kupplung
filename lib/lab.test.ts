import { describe, it, expect } from "vitest";
import { scaleLayout, tickStepCm, monthRuns, fft, spectrogram, SCALE_REFS } from "./lab";

describe("lab", () => {
  it("Maßstab: größeres Objekt füllt die Breite, Verhältnis stimmt", () => {
    const l = scaleLayout(46, "coin", 460);
    expect(l.speciesPx).toBeCloseTo(460); expect(l.refPx / l.speciesPx).toBeCloseTo(SCALE_REFS.coin.cm / 46);
  });
  it("Skalenabstand liefert ≤12 Striche", () => {
    for (const t of [0.8, 5, 14, 175, 900]) expect(t / tickStepCm(t)).toBeLessThanOrEqual(12);
  });
  it("Monatsläufe inkl. Jahreswechsel", () => {
    expect(monthRuns([11, 12, 1, 2, 6])).toEqual([[6, 1], [11, 4]]);
    expect(monthRuns([])).toEqual([]);
    expect(monthRuns([1,2,3,4,5,6,7,8,9,10,11,12])).toEqual([[1, 12]]);
  });
  it("FFT findet die Sinusfrequenz", () => {
    const n = 1024, sr = 8000, f = 1000; const x = new Float32Array(n).map((_, i) => Math.sin((2 * Math.PI * f * i) / sr));
    const frames = spectrogram(x, n, n);
    const peak = frames[0]!.indexOf(Math.max(...frames[0]!));
    expect((peak * sr) / n).toBeCloseTo(f, -1);
    const re = new Float32Array(8).fill(1), im = new Float32Array(8); fft(re, im);
    expect(re[0]).toBeCloseTo(8);
  });
});
