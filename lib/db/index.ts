import Dexie, { type EntityTable } from "dexie";
import type { FieldNote } from "@/lib/types";
import type { Progress } from "@/lib/progress";
import type { QMode } from "@/lib/quiz";

/** Protokoll jeder Antwort (für Verwechslungspaare und Statistik). */
export interface LoggedAnswer { id?: number; speciesId: string; given: string; correct: boolean; mode: QMode; at: number }

export class KabinettDB extends Dexie {
  notes!: EntityTable<FieldNote, "id">;
  progress!: EntityTable<Progress, "speciesId">;
  answers!: EntityTable<LoggedAnswer, "id">;

  constructor(name = "naturkabinett") {
    super(name);
    this.version(1).stores({ cards: "id, speciesId, deckId, fsrs.due", decks: "id, name", sessions: "id, startedAt", notes: "id, speciesId, kind, date", mastery: "speciesId" });
    this.version(2).stores({ learn: "speciesId, fsrs.due" });
    // v3: ein Lernermodell (progress) statt Karteikarten-SRS, Lernstand und Mastery-Cache
    this.version(3).stores({ cards: null, decks: null, sessions: null, mastery: null, learn: null, progress: "speciesId, due", answers: "++id, speciesId, at" });
  }
}

let _db: KabinettDB | undefined;
export const getDB = () => (_db ??= new KabinettDB());

export interface Backup { version: 2; exportedAt: number; tables: Record<string, unknown[]> }

export async function exportBackup(db: KabinettDB): Promise<Backup> {
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) tables[t.name] = await t.toArray();
  return { version: 2, exportedAt: Date.now(), tables };
}

export async function importBackup(db: KabinettDB, b: Backup): Promise<void> {
  if (b.version !== 2) throw new Error("Diese Sicherung stammt aus einer älteren App-Version und kann nicht eingelesen werden.");
  await db.transaction("rw", db.tables, async () => {
    for (const t of db.tables) { await t.clear(); const rows = b.tables[t.name]; if (rows?.length) await t.bulkAdd(rows); }
  });
}
