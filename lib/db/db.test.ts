import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { KabinettDB, exportBackup, importBackup } from "./index";
import { recordAnswer } from "@/lib/progress";

describe("KabinettDB", () => {
  it("Export → Import ist verlustfrei", async () => {
    const a = new KabinettDB("a"); const b = new KabinettDB("b");
    await a.notes.add({ id: "n1", speciesId: "DE-AVE-001", kind: "mnemonic", text: "Zilp-Zalp", date: 1 });
    await a.progress.put(recordAnswer(undefined, { speciesId: "DE-AVE-001", mode: "image", correct: true, now: 1 }));
    await a.answers.add({ speciesId: "DE-AVE-001", given: "DE-AVE-001", correct: true, mode: "image", at: 1 });
    await importBackup(b, await exportBackup(a));
    expect(await b.notes.toArray()).toEqual(await a.notes.toArray());
    expect(await b.progress.get("DE-AVE-001")).toEqual(await a.progress.get("DE-AVE-001"));
    expect(await b.answers.count()).toBe(1);
  });
});
