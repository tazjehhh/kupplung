/** Bestimmungsmerkmale im Hauptfoto (Position in Prozent), einzeln am Bild gesetzt. Gilt nur für genau dieses Foto. */
import data from "@/data/spots.json";
import type { MediaAsset, Species } from "./types";

export interface Spot { x: number; y: number; label: string; why: string }
const RAW = data as unknown as Record<string, { url: string; spots: Array<[number, number, string, string]> }>;

export function spotsFor(s: Species, img: MediaAsset | undefined): Spot[] {
  const r = RAW[s.id];
  return r && img && r.url === img.url ? r.spots.map(([x, y, label, why]) => ({ x, y, label, why })) : [];
}
