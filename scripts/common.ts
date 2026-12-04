import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Species } from "../lib/types.ts";

export const SPECIES_DIR = join(import.meta.dirname, "..", "data", "species");
export const UA = "Naturkabinett/0.1 (Lern-App Artenkenntnis; nicht-kommerziell)";

export function loadAll(): Array<{ file: string; list: Species[] }> {
  return readdirSync(SPECIES_DIR).filter((f) => f.endsWith(".json")).map((f) => ({
    file: join(SPECIES_DIR, f), list: JSON.parse(readFileSync(join(SPECIES_DIR, f), "utf8")) as Species[] }));
}
export const save = (file: string, list: Species[]) => writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getJson<T>(url: string, tries = 4): Promise<T> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (r.ok) return (await r.json()) as T;
    if (i >= tries || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`${r.status} ${url}`);
    await sleep(1000 * 2 ** i);
  }
}
