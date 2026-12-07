import { getDB } from "./db";
import { makeCards } from "./srs";
import type { CardTemplate, Deck, Species } from "./types";

/** Legt ein Deck an (oder ergänzt fehlende Karten) – idempotent, Lernstand bleibt erhalten. */
export async function ensureDeck(id: string, name: string, species: Species[], templates: CardTemplate[]): Promise<Deck> {
  const db = getDB();
  return db.transaction("rw", db.decks, db.cards, async () => {
    const deck: Deck = (await db.decks.get(id)) ?? { id, name, speciesIds: [], createdAt: Date.now() };
    deck.speciesIds = [...new Set([...deck.speciesIds, ...species.map((s) => s.id)])]; deck.name = name;
    await db.decks.put(deck);
    const fresh = makeCards(id, species, templates); const have = new Set(await db.cards.where("deckId").equals(id).primaryKeys());
    await db.cards.bulkAdd(fresh.filter((c) => !have.has(c.id)));
    return deck;
  });
}

/** Virtuelles Deck: alle fälligen Karten aus allen Stapeln. */
export const ALL_DUE: Deck = { id: "*", name: "Alle fälligen Karten", speciesIds: [], createdAt: 0 };

export async function dueCount(now = Date.now()): Promise<number> {
  return getDB().cards.where("fsrs.due").belowOrEqual(now).filter((c) => c.fsrs.reps > 0).count();
}
