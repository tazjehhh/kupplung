import { describe, it, expect } from "vitest";
import { newState, review, preview, masteryLevel } from "./srs";
describe("FSRS", () => {
  it("‚Gut‘ verlängert Intervalle monoton, ‚Nochmal‘ setzt zurück", () => {
    let s = newState(0); let t = 0;
    for (let i = 0; i < 4; i++) { s = review(s, 3, t); t = s.due; }
    expect(s.scheduledDays).toBeGreaterThan(5); expect(masteryLevel(s)).toBeGreaterThanOrEqual(2);
    const lapsed = review(s, 1, t); expect(lapsed.lapses).toBe(1); expect(lapsed.due - t).toBeLessThan(86400000);
  });
  it("Vorschau: Leicht > Gut > Schwer > Nochmal", () => {
    const p = preview(review(newState(0), 3, 0), 600000);
    expect(p[4]).toBeGreaterThan(p[3]); expect(p[3]).toBeGreaterThan(p[2]); expect(p[2]).toBeGreaterThanOrEqual(p[1]);
  });
});
