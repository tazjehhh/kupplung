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

/* ---------- Erkundung: Index, Zusammenfassen von Ketten, Zählungen ---------- */

export const nodeKey = (rank: string, name: string) => `${rank}:${name}`;

export interface TreeIndex {
  root: TaxNode;
  /** Knoten per "rank:name". */
  byKey: Map<string, TaxNode>;
  parent: Map<TaxNode, TaxNode>;
  /** Art-IDs unterhalb eines Knotens (bei einer Art: sie selbst). */
  leaves: Map<TaxNode, string[]>;
}

export function indexTree(root: TaxNode): TreeIndex {
  const byKey = new Map<string, TaxNode>(), parent = new Map<TaxNode, TaxNode>(), leaves = new Map<TaxNode, string[]>();
  const walk = (n: TaxNode): string[] => {
    if (n.species) { leaves.set(n, [n.species.id]); return leaves.get(n)!; }
    byKey.set(nodeKey(n.rank, n.name), n);
    const ids: string[] = [];
    for (const c of n.children ?? []) { parent.set(c, n); for (const id of walk(c)) ids.push(id); }
    leaves.set(n, ids); return ids;
  };
  walk(root);
  return { root, byKey, parent, leaves };
}

export function findNode(ix: TreeIndex, rank?: string, name?: string): TaxNode | undefined {
  return rank && name ? ix.byKey.get(nodeKey(rank, name)) : undefined;
}

/** Folgt Ketten mit genau einem (Nicht-Arten-)Kind bis zum ersten Knoten, an dem es etwas zu wählen gibt. */
export function collapseChain(n: TaxNode, stopAtFamily = false): TaxNode {
  while (n.children && n.children.length === 1 && !n.children[0]!.species && !(stopAtFamily && n.rank === "family")) n = n.children[0]!;
  return n;
}

export type TreeItem = { kind: "node"; node: TaxNode } | { kind: "species"; species: Species };

/** Kinder, wie sie angezeigt werden: Einzelketten (z. B. Familie mit nur einer Gattung) werden übersprungen. */
export function displayChildren(n: TaxNode): TreeItem[] {
  let kids = collapseChain(n).children ?? [];
  return kids.map((k): TreeItem => {
    if (k.species) return { kind: "species", species: k.species };
    const full = collapseChain(k);
    if (full.children?.length === 1 && full.children[0]!.species) return { kind: "species", species: full.children[0]!.species };
    return { kind: "node", node: collapseChain(k, true) };
  });
}

/** Wege von der Wurzel (ohne Wurzel) bis n, ohne übersprungene Einzelketten-Ebenen. */
export function breadcrumbPath(ix: TreeIndex, n: TaxNode): TaxNode[] {
  const path: TaxNode[] = [];
  for (let c: TaxNode | undefined = n; c && c !== ix.root; c = ix.parent.get(c)) path.unshift(c);
  return path.filter((p, i) => i === path.length - 1 || (p.children?.length ?? 0) !== 1);
}
