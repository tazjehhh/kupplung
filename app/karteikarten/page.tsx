"use client";
import { audioSrc } from "@/lib/media";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getDB } from "@/lib/db";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type CardTemplate, type Deck, type Flashcard, type GroupId } from "@/lib/types";
import { TEMPLATES, makeCards } from "@/lib/srs";
import { toAnkiTsv, download } from "@/lib/export";
import { SpeciesPicker } from "@/components/archive/SpeciesPicker";
import { Study } from "@/components/study/Study";
import { PrintSheet } from "@/components/study/PrintSheet";
import { precacheMedia } from "@/components/shell/PwaRegister";

const BY_ID = new Map(ALL_SPECIES.map((s) => [s.id, s]));
const btn = "mono min-h-11 border border-line px-3 text-xs";

export default function Karteikarten() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [counts, setCounts] = useState<Record<string, { due: number; fresh: number; total: number }>>({});
  const [study, setStudy] = useState<Deck | null>(null);
  const [print, setPrint] = useState<Flashcard[] | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    const db = getDB(); const ds = await db.decks.toArray(); setDecks(ds); const now = Date.now();
    const c: Record<string, { due: number; fresh: number; total: number }> = {};
    for (const d of ds) {
      const cards = await db.cards.where("deckId").equals(d.id).toArray();
      c[d.id] = { total: cards.length, fresh: cards.filter((x) => x.fsrs.reps === 0).length, due: cards.filter((x) => x.fsrs.reps > 0 && x.fsrs.due <= now).length };
    }
    setCounts(c);
  }, []);
  useEffect(() => { void load(); }, [load, study]);

  const createDeck = async (name: string, ids: string[], templates: CardTemplate[]) => {
    const db = getDB(); const id = crypto.randomUUID();
    await db.transaction("rw", db.decks, db.cards, async () => {
      await db.decks.add({ id, name, speciesIds: ids, createdAt: Date.now() });
      await db.cards.bulkAdd(makeCards(id, ids.map((x) => BY_ID.get(x)!).filter(Boolean), templates));
    });
    setEditing(false); void load();
  };
  const removeDeck = async (d: Deck) => {
    if (!confirm(`Deck „${d.name}“ mit Lernstand löschen?`)) return;
    const db = getDB();
    await db.transaction("rw", db.decks, db.cards, async () => { await db.cards.where("deckId").equals(d.id).delete(); await db.decks.delete(d.id); });
    void load();
  };
  const exportDeck = async (d: Deck, kind: "anki" | "json" | "print") => {
    const cards = await getDB().cards.where("deckId").equals(d.id).toArray();
    if (kind === "anki") download(`${d.name}.txt`, toAnkiTsv(cards, BY_ID, `Naturkabinett::${d.name}`));
    else if (kind === "json") download(`${d.name}.json`, JSON.stringify({ deck: d, cards }, null, 1), "application/json");
    else setPrint(cards);
  };
  const onReviewed = useCallback((sid: string, lvl: number) => {
    void getDB().mastery.get(sid).then((m) => getDB().mastery.put({ speciesId: sid, level: Math.max(m?.level ?? 0, lvl) as 0 | 1 | 2 | 3 | 4, updatedAt: Date.now() }));
  }, []);

  if (print) return <PrintSheet cards={print} byId={BY_ID} onClose={() => setPrint(null)} />;
  if (study) return <Study deck={study} byId={BY_ID} onClose={() => setStudy(null)} onReviewed={onReviewed} />;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-primary md:text-4xl">Lernen mit Karteikarten</h1>
          <p className="text-sm text-soft">Karte antippen zum Umdrehen, dann sagen, wie gut du es wusstest. Die App zeigt dir schwierige Arten öfter.</p>
        </div>
        <button onClick={() => setEditing((v) => !v)} className={`${btn} border-accent text-accent`}>{editing ? "Abbrechen" : "+ Eigener Stapel"}</button>
      </header>
      {editing && <DeckEditor onCreate={createDeck} />}
      {decks.length === 0 && !editing && <QuickStart onCreate={createDeck} />}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {decks.map((d) => {
          const c = counts[d.id];
          return (
            <li key={d.id} className="card flex flex-col p-4">
              <h2 className="font-display text-2xl text-primary">{d.name}</h2>
              <p className="mono text-xs text-soft">{d.speciesIds.length} Arten · {c?.total ?? 0} Karten</p>
              <p className="mono mt-2 text-sm"><span className="text-accent">{c?.due ?? 0} fällig</span> · {c?.fresh ?? 0} neu</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => setStudy(d)} className={`${btn} border-accent text-accent`}>Lernen</button>
                <button onClick={() => void exportDeck(d, "anki")} className={btn}>Anki</button>
                <button onClick={() => void exportDeck(d, "json")} className={btn}>JSON</button>
                <button onClick={() => void exportDeck(d, "print")} className={btn}>Druck/PDF</button>
                <button onClick={() => { precacheMedia(d.speciesIds.flatMap((id) => { const sp = BY_ID.get(id); const m = sp?.media;
                  return [m?.primaryImage?.url, m?.maleImage?.url, m?.femaleImage?.url, sp?.audio?.songUrl ? audioSrc(sp.audio.songUrl) : undefined].filter((u): u is string => !!u); })); alert("Medien werden für die Offline-Nutzung geladen."); }} className={btn}>Offline laden</button>
                <button onClick={() => void removeDeck(d)} className={`${btn} text-soft`} aria-label={`${d.name} löschen`}>✕</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function QuickStart({ onCreate }: { onCreate: (n: string, ids: string[], t: CardTemplate[]) => void }) {
  const groups = (Object.keys(GROUPS) as GroupId[])
    .map((g) => ({ g, ids: ALL_SPECIES.filter((s) => s.group === g).map((s) => s.id) }))
    .filter((x) => x.ids.length);
  return (
    <section className="card p-4">
      <h2 className="font-display text-xl">Los geht’s – wähle eine Gruppe</h2>
      <p className="text-sm text-soft">Tipp: Mit den Vögeln oder Amphibien anfangen. Später kannst du eigene Stapel anlegen.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {groups.map(({ g, ids }) => (
          <button key={g} onClick={() => onCreate(`Alle ${GROUPS[g].label}`, ids, ["photo→name", "traits→name", "german→latin", "audio→name"])} className={btn}>
            {GROUPS[g].label} ({ids.length})
          </button>
        ))}
      </div>
    </section>
  );
}

function DeckEditor({ onCreate }: { onCreate: (n: string, ids: string[], t: CardTemplate[]) => void }) {
  const [name, setName] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [tpl, setTpl] = useState<CardTemplate[]>(["photo→name", "traits→name"]);
  const addGroup = (g: GroupId) => setIds((x) => [...new Set([...x, ...ALL_SPECIES.filter((s) => s.group === g).map((s) => s.id)])]);
  const sel = useMemo(() => ids.map((i) => BY_ID.get(i)!).filter(Boolean), [ids]);
  return (
    <section className="card space-y-3 p-4">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Deckname, z. B. „Klausur Bestimmungsübungen SoSe“" aria-label="Deckname"
        className="min-h-11 w-full border border-line bg-bg px-3 text-base md:text-sm" />
      <SpeciesPicker exclude={ids} onPick={(id) => setIds((x) => [...x, id])} />
      <div className="flex flex-wrap gap-1">
        {(Object.keys(GROUPS) as GroupId[]).filter((g) => ALL_SPECIES.some((s) => s.group === g)).map((g) => (
          <button key={g} onClick={() => addGroup(g)} className={btn}>+ {GROUPS[g].label}</button>
        ))}
      </div>
      {sel.length > 0 && (
        <ul className="flex max-h-40 flex-wrap gap-1 overflow-auto">
          {sel.map((s) => (
            <li key={s.id}><button onClick={() => setIds((x) => x.filter((y) => y !== s.id))} className="mono min-h-9 border border-line px-2 text-[11px]">{s.names.german} ✕</button></li>
          ))}
        </ul>
      )}
      <fieldset>
        <legend className="mono text-xs text-soft">Kartenvorlagen (Vorderseite → Rückseite)</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {(Object.keys(TEMPLATES) as CardTemplate[]).map((t) => (
            <label key={t} className="mono flex min-h-11 items-center gap-1.5 border border-line px-2 text-xs">
              <input type="checkbox" checked={tpl.includes(t)} onChange={(e) => setTpl((x) => (e.target.checked ? [...x, t] : x.filter((y) => y !== t)))} />
              {TEMPLATES[t].label}
            </label>
          ))}
        </div>
      </fieldset>
      <button disabled={!name.trim() || !ids.length || !tpl.length} onClick={() => onCreate(name.trim(), ids, tpl)}
        className={`${btn} border-accent text-accent disabled:opacity-40`}>Deck anlegen ({ids.length} Arten)</button>
    </section>
  );
}
