import Dexie, { type EntityTable } from "dexie";
import type { Flashcard, Deck, QuizSession, FieldNote } from "@/lib/types";

export interface Mastery { speciesId: string; level: 0 | 1 | 2 | 3 | 4; updatedAt: number }

export class KabinettDB extends Dexie {
  cards!: EntityTable<Flashcard, "id">;
  decks!: EntityTable<Deck, "id">;
  sessions!: EntityTable<QuizSession, "id">;
  notes!: EntityTable<FieldNote, "id">;
  mastery!: EntityTable<Mastery, "speciesId">;

  constructor(name = "naturkabinett") {
    super(name);
    this.version(1).stores({
      cards: "id, speciesId, deckId, fsrs.due",
      decks: "id, name",
      sessions: "id, startedAt",
      notes: "id, speciesId, kind, date",
      mastery: "speciesId",
    });
  }
}

let _db: KabinettDB | undefined;
export const getDB = () => (_db ??= new KabinettDB());

export interface Backup { version: 1; exportedAt: number; cards: Flashcard[]; decks: Deck[];
  sessions: QuizSession[]; notes: FieldNote[]; mastery: Mastery[] }

export async function exportBackup(db: KabinettDB): Promise<Backup> {
  const [cards, decks, sessions, notes, mastery] = await Promise.all(
    [db.cards, db.decks, db.sessions, db.notes, db.mastery].map((t) => t.toArray()));
  return { version: 1, exportedAt: Date.now(), cards, decks, sessions, notes, mastery } as Backup;
}

export async function importBackup(db: KabinettDB, b: Backup): Promise<void> {
  if (b.version !== 1) throw new Error("Unbekannte Backup-Version");
  await db.transaction("rw", [db.cards, db.decks, db.sessions, db.notes, db.mastery], async () => {
    await Promise.all([db.cards.clear(), db.decks.clear(), db.sessions.clear(), db.notes.clear(), db.mastery.clear()]);
    await db.cards.bulkAdd(b.cards); await db.decks.bulkAdd(b.decks); await db.sessions.bulkAdd(b.sessions);
    await db.notes.bulkAdd(b.notes); await db.mastery.bulkAdd(b.mastery);
  });
}
