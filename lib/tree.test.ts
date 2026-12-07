import { it, expect } from "vitest";
import { buildTree } from "./tree";
import { ALL_SPECIES } from "./species";
it("Baum enthält jede Art genau einmal als Blatt", () => {
  const leaves: string[] = []; const walk = (n: ReturnType<typeof buildTree>) => { if (n.species) leaves.push(n.species.id); n.children?.forEach(walk); };
  walk(buildTree(ALL_SPECIES)); expect(leaves.sort()).toEqual(ALL_SPECIES.map((s) => s.id).sort());
});
import { indexTree, findNode, collapseChain, displayChildren, breadcrumbPath } from "./tree";
const ix = indexTree(buildTree(ALL_SPECIES));
it("findet Knoten per Rang und Name", () => {
  const s = ALL_SPECIES[0]!; const n = findNode(ix, "family", s.taxonomy.family);
  expect(n?.name).toBe(s.taxonomy.family);
  expect(ix.leaves.get(n!)).toContain(s.id);
  expect(findNode(ix, "family", "Gibtesnicht")).toBeUndefined();
});
it("fasst Einzelketten zusammen und überspringt die Gattung bei nur einer Gattung", () => {
  const mk = (name: string, rank: string, children: any[]) => ({ name, rank, children });
  const sp = (id: string) => ({ name: id, rank: "species", species: { id } as any });
  const root = mk("r", "domain", [mk("K", "kingdom", [mk("P", "phylum", [mk("C", "class", [mk("O1", "order", [mk("F", "family", [mk("G", "genus", [sp("a"), sp("b")])])]), mk("O2", "order", [mk("F2", "family", [mk("G2", "genus", [sp("c")])])])])])])]);
  const t = indexTree(root);
  expect(collapseChain(root).name).toBe("C");
  expect(collapseChain(findNode(t, "order", "O1")!, true).name).toBe("F");
  const kids = displayChildren(findNode(t, "class", "C")!);
  expect(kids.map((k) => (k.kind === "node" ? k.node.name : k.species.id))).toEqual(["F", "c"]);
  expect(displayChildren(findNode(t, "family", "F")!).map((k) => k.kind)).toEqual(["species", "species"]);
  expect(breadcrumbPath(t, findNode(t, "family", "F")!).map((n) => n.name)).toEqual(["C", "F"]);
});
