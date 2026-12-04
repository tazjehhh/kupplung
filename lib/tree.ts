import type { Species } from "./types";

export interface TaxNode { name: string; rank: string; children?: TaxNode[]; species?: Species }
const RANKS = ["kingdom", "phylum", "class", "order", "family", "genus"] as const;

/** Baut den Taxonomie-Baum Reich → … → Art. */
export function buildTree(list: Species[]): TaxNode {
  const root: TaxNode = { name: "Eukaryota", rank: "domain", children: [] };
  for (const s of list) {
    let node = root;
    for (const r of RANKS) {
      const name = s.taxonomy[r];
      let child = node.children!.find((c) => c.name === name && c.rank === r);
      if (!child) { child = { name, rank: r, children: [] }; node.children!.push(child); }
      node = child;
    }
    node.children!.push({ name: s.names.scientific, rank: "species", species: s });
  }
  const sort = (n: TaxNode) => { n.children?.sort((a, b) => a.name.localeCompare(b.name)); n.children?.forEach(sort); };
  sort(root); return root;
}
