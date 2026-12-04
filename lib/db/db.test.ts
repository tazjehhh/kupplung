import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { KabinettDB, exportBackup, importBackup } from "./index";

describe("KabinettDB", () => {
  it("Export → Import ist verlustfrei", async () => {
    const a = new KabinettDB("a"); const b = new KabinettDB("b");
    await a.notes.add({ id: "n1", speciesId: "DE-AVE-001", kind: "mnemonic", text: "Zilp-Zalp", date: 1 });
    await a.mastery.put({ speciesId: "DE-AVE-001", level: 2, updatedAt: 1 });
    await importBackup(b, await exportBackup(a));
    expect(await b.notes.toArray()).toEqual(await a.notes.toArray());
    expect(await b.mastery.get("DE-AVE-001")).toMatchObject({ level: 2 });
  });
});
