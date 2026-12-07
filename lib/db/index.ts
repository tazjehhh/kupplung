import Dexie, { type EntityTable } from "dexie";
import type { Flashcard, Deck, QuizSession, FieldNote } from "@/lib/types";
import type { LearnState } from "@/lib/learn";

export interface Mastery { speciesId: string; level: 0 | 1 | 2 | 3 | 4; updatedAt: number }

export class KabinettDB extends Dexie {
  cards!: EntityTable<Flashcard, "id">;
  decks!: EntityTable<Deck, "id">;
  sessions!: EntityTable<QuizSession, "id">;
  notes!: EntityTable<FieldNote, "id">;
  mastery!: EntityTable<Mastery, "speciesId">;
  learn!: EntityTable<LearnState, "speciesId">;

  constructor(name = "naturkabinett") {
    super(name);
    this.version(1).stores({
      cards: "id, speciesId, deckId, fsrs.due",
      decks: "id, name",
      sessions: "id, startedAt",
      notes: "id, speciesId, kind, date",
      mastery: "speciesId",
    });
    this.version(2).stores({ learn: "speciesId, fsrs.due" });
  }
}

let _db: KabinettDB | undefined;
export const getDB = () => (_db ??= new KabinettDB());

export interface Backup { version: 1; exportedAt: number; cards: Flashcard[]; decks: Deck[];
  sessions: QuizSession[]; notes: FieldNote[]; mastery: Mastery[]; learn?: LearnState[] }

export async function exportBackup(db: KabinettDB): Promise<Backup> {
  const [cards, decks, sessions, notes, mastery, learn] = await Promise.all(
    [db.cards, db.decks, db.sessions, db.notes, db.mastery, db.learn].map((t) => t.toArray()));
  return { version: 1, exportedAt: Date.now(), cards, decks, sessions, notes, mastery, learn } as Backup;
}

export async function importBackup(db: KabinettDB, b: Backup): Promise<void> {
  if (b.version !== 1) throw new Error("Unbekannte Backup-Version");
  await db.transaction("rw", [db.cards, db.decks, db.sessions, db.notes, db.mastery, db.learn], async () => {
    await Promise.all([db.cards.clear(), db.decks.clear(), db.sessions.clear(), db.notes.clear(), db.mastery.clear(), db.learn.clear()]);
    await db.learn.bulkAdd(b.learn ?? []);
    await db.cards.bulkAdd(b.cards); await db.decks.bulkAdd(b.decks); await db.sessions.bulkAdd(b.sessions);
    await db.notes.bulkAdd(b.notes); await db.mastery.bulkAdd(b.mastery);
  });
}
