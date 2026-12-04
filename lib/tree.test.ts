import { it, expect } from "vitest";
import { buildTree } from "./tree";
import { ALL_SPECIES } from "./species";
it("Baum enthält jede Art genau einmal als Blatt", () => {
  const leaves: string[] = []; const walk = (n: ReturnType<typeof buildTree>) => { if (n.species) leaves.push(n.species.id); n.children?.forEach(walk); };
  walk(buildTree(ALL_SPECIES)); expect(leaves.sort()).toEqual(ALL_SPECIES.map((s) => s.id).sort());
});
