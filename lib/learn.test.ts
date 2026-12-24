import { describe, expect, it } from "vitest";
import { ALL_SPECIES, SPECIES_BY_ID } from "./species";
import { mulberry } from "./quiz";
import { FACET_OF, introduce, recordAnswer, remember, type Progress } from "./progress";
import { abilityByGroup, altImage, START_ABILITY, DONT_KNOW, focusPool, nextStep, photosOf, type FocusId, type SessionCtx } from "./learn";

const NOW = Date.UTC(2026, 4, 10);
function ctxFor(prog: Map<string, Progress>, focus: FocusId = "all", practice = false): SessionCtx {
  const pool = focusPool(ALL_SPECIES, focus, prog, 5, NOW);
  return { all: ALL_SPECIES, byId: SPECIES_BY_ID, pool, poolIds: new Set(pool.map((s) => s.id)), prog, now: NOW, month: 5, rng: mulberry(7), round: 12, practice, log: [] };
}
/** Spielt eine Runde; `answer` entscheidet je Schritt richtig/falsch; Vortests: `knows`. */
function play(ctx: SessionCtx, answer: (i: number) => boolean, knows = () => false) {
  const prog = ctx.prog as Map<string, Progress>;
  for (let i = 0; i < 20; i++) {
    const st = nextStep(ctx); if (!st) break;
    expect(st.q.options.some((o) => o.id === st.q.correctId)).toBe(true);
    if (st.kind === "pretest") {
      const k = knows(); ctx.log.push({ id: st.species.id, kind: "pretest", correct: k, given: k ? st.species.id : DONT_KNOW });
      prog.set(st.species.id, k ? recordAnswer(undefined, { speciesId: st.species.id, mode: "image", correct: true, now: NOW, knewIt: true, image: st.q.prompt.image?.url }) : introduce(st.species.id, NOW));
    } else {
      const ok = answer(i); const wrong = st.q.options.find((o) => o.id !== st.q.correctId)!.id;
      ctx.log.push({ id: st.species.id, kind: st.kind, correct: ok, given: ok ? st.species.id : wrong, mode: st.q.mode });
      prog.set(st.species.id, recordAnswer(prog.get(st.species.id), { speciesId: st.species.id, mode: st.q.mode, correct: ok, now: NOW, image: st.q.prompt.image?.url }));
    }
  }
  return ctx.log;
}

describe("Lernrunde", () => {
  it("führt neue Arten per Vortest ein, festigt sie und endet ohne neue Art am Schluss", () => {
    const log = play(ctxFor(new Map()), () => true);
    expect(log.length).toBe(12);
    expect(log[0]!.kind).toBe("pretest");
    expect(log.filter((l) => l.kind === "pretest").length).toBeLessThanOrEqual(4);
    expect(log.slice(-3).some((l) => l.kind === "pretest")).toBe(false);
    for (let i = 2; i < log.length; i++) expect(log.slice(i - 2, i + 1).every((l) => l.kind === "pretest")).toBe(false);
    const first = log[0]!.id; expect(log.filter((l) => l.id === first && l.kind !== "pretest").length).toBeGreaterThanOrEqual(2);
  });
  it("beginnt mit vertrauten Arten (Wirbeltiere/Pflanzen)", () => {
    const log = play(ctxFor(new Map()), () => true);
    const g = SPECIES_BY_ID.get(log[0]!.id)!.group; expect(["birds", "mammals", "plants", "amphibians"]).toContain(g);
  });
  it("wer die Art kennt, muss sie nicht einüben", () => {
    const log = play(ctxFor(new Map()), () => true, () => true);
    const first = log[0]!.id; expect(log.filter((l) => l.id === first).length).toBe(1);
  });
  it("bremst neue Arten bei Fehlern und fragt Fehler erneut ab", () => {
    const log = play(ctxFor(new Map()), () => false);
    expect(log.filter((l) => l.kind === "pretest" && !l.correct).length).toBeLessThan(3);
  });
  it("bei großem Rückstand keine neuen Arten", () => {
    const prog = new Map<string, Progress>();
    for (const s of ALL_SPECIES.slice(0, 40)) prog.set(s.id, recordAnswer(undefined, { speciesId: s.id, mode: "image", correct: true, now: NOW - 1e10 }));
    const log = play(ctxFor(prog), () => true);
    expect(log.some((l) => l.kind === "pretest")).toBe(false);
  });
  it("„Jetzt draußen“ enthält auch Ganzjahresarten im Winter", () => {
    expect(focusPool(ALL_SPECIES, "season", new Map(), 12).length).toBeGreaterThan(150);
  });
  it("fragt abwechselnd über Foto, Stimme und Merkmale ab", () => {
    const prog = new Map<string, Progress>();
    for (const s of ALL_SPECIES.filter((x) => x.group === "birds").slice(0, 30)) prog.set(s.id, recordAnswer(undefined, { speciesId: s.id, mode: "image", correct: true, now: NOW - 1e10 }));
    const log = play(ctxFor(prog, "group:birds", true), () => true).filter((l) => l.kind !== "contrast");
    const facets = new Set(log.map((l) => FACET_OF[l.mode!]));
    expect(facets.size).toBeGreaterThanOrEqual(2);
    const seen = log.filter((l) => FACET_OF[l.mode!] === "visual").length; expect(seen).toBeGreaterThanOrEqual(log.length * 0.5); expect(seen).toBeLessThan(log.length * 0.9);
  });
  it("Übungsmodus führt keine neuen Arten ein", () => {
    const log = play(ctxFor(new Map(), "group:amphibians", true), () => true);
    expect(log.length).toBeGreaterThan(0); expect(log.some((l) => l.kind === "pretest")).toBe(false);
  });
  it("wer alles kennt, bekommt trotzdem eine volle Runde – und zunehmend schwierigere Arten", () => {
    const prog = new Map<string, Progress>(); const d: number[] = [];
    for (let r = 0; r < 4; r++) { const c = ctxFor(prog); c.rng = mulberry(r + 1); const log = play(c, () => true, () => true); expect(log.length).toBe(12); d.push(log.reduce((a, l) => a + SPECIES_BY_ID.get(l.id)!.learningMeta.difficulty, 0) / log.length); }
    expect(Math.max(...d)).toBeGreaterThan(3); expect(Math.max(...abilityByGroup(prog, SPECIES_BY_ID).values())).toBeGreaterThan(START_ABILITY + 0.5);
  });
  it("nach einer Verwechslung kommen sofort beide Fotos nebeneinander", () => {
    const a = ALL_SPECIES.find((s) => s.names.german === "Fitis")!, b = SPECIES_BY_ID.get(a.identification.confusionSpecies.find((c) => c.speciesId)!.speciesId!)!;
    const c = ctxFor(new Map([[a.id, introduce(a.id, NOW)]])); c.log.push({ id: a.id, kind: "review", correct: false, given: b.id, mode: "image" });
    const st = nextStep(c)!; expect(st.q.mode).toBe("pair"); expect(st.q.prompt.photos!.map((p) => p.id).sort()).toEqual([a.id, b.id].sort());
  });
  it("Fotos rotieren: erst alle verschiedenen, dann das am längsten nicht gezeigte", () => {
    const s = ALL_SPECIES.find((x) => photosOf(x).length >= 4)!; let shown: string[] = []; const n = photosOf(s).length;
    for (let i = 0; i < n; i++) shown = remember(shown, (altImage(s, Math.random, shown) ?? s.media.primaryImage!).url)!;
    expect(new Set(shown).size).toBe(n); expect((altImage(s, Math.random, shown) ?? s.media.primaryImage!).url).toBe(shown[0]);
  });
});
