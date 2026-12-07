"use client";
import { useEffect, useSyncExternalStore } from "react";
import { getDB, type LoggedAnswer } from "@/lib/db";
import type { Progress } from "@/lib/progress";

/* Gemeinsamer, einmal geladener Lernstand für alle Komponenten; Schreiben nur über saveProgress. */
let cache: Map<string, Progress> | null = null;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function loadProgress(): Promise<Map<string, Progress>> {
  loading ??= getDB().progress.toArray().then((ps) => { cache = new Map(ps.map((p) => [p.speciesId, p])); emit(); });
  return loading.then(() => cache!);
}

export async function saveProgress(p: Progress, answer?: Omit<LoggedAnswer, "id">): Promise<void> {
  const db = getDB();
  (cache ??= new Map()).set(p.speciesId, p); cache = new Map(cache); emit();
  await db.transaction("rw", db.progress, db.answers, async () => { await db.progress.put(p); if (answer) await db.answers.add(answer); });
}

/** Aktueller Lernstand (null während des ersten Ladens). */
export function useProgress(): ReadonlyMap<string, Progress> | null {
  useEffect(() => { void loadProgress(); }, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => cache, () => null);
}

/** Nach einem Backup-Import neu laden. */
export function resetProgressCache() { cache = null; loading = null; void loadProgress(); }
