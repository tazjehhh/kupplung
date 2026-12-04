# Arbeitsanweisung: Artdatensätze Naturkabinett

Ziel: Eine JSON-Datei `data/species/<datei>.json` = Array von `Species` (Schema: `lib/types.ts`).
Musterdatensatz: `data/species/birds.json` (Mönchsgrasmücke, DE-AVE-001) – Stil und Detailtiefe übernehmen.

## Pflichtregeln
- `id` = `DE-<PRÄFIX>-NNN` fortlaufend (Präfixe siehe `lib/validate.ts`), `catalogNumber` = `NK-<id>`.
- `names.scientific` = exakt `taxonomy.genus + " " + taxonomy.species`, aktuell gültiges Binomen nach GBIF Backbone.
  `authorYear` mit Klammern nur, wenn die Art heute in anderer Gattung steht als bei der Erstbeschreibung.
- `taxonomy.family/order/class` so schreiben, wie GBIF sie führt (Prüfung: `validate-taxa.ts` meldet Abweichungen).
- Deutsch, fachlich präzise, knapp. `summary` 2–3 Sätze; `keyDiagnosticTraits` 3–5 echte Trennmerkmale.
- `confusionSpecies`: mind. 1, mit exaktem Trennmerkmal („X hat …, während Y …“). `speciesId` nur setzen, wenn die Art in derselben Datei steht.
- `sexualDimorphism`: wenn ja, `maleTraits` und `femaleTraits` füllen.
- `developmentalStages`: bei Larven/Kaulquappen/Raupen/Querdern/Jugendkleidern/Polyp-Meduse `hasDistinctStages: true` mit Stadien.
- `ecology.distributionRegions` ⊂ ["nordsee","ostsee","tiefland","mittelgebirge","alpen"]; `phenologyMonths` 1–12.
- `taxonSpecificData` je Gruppe sinnvoll füllen (Ellenberg/Blütenformel/Giftigkeit bei Pflanzen; Zahnformel/Spuren/Aktivität bei Säugern; Zugstatus bei Vögeln; fishZone bei Fischen).
- `media: {}` leer lassen – Fotos holt `scripts/hydrate-media.ts`. KEINE erfundenen URLs.
- Vögel: `audio` mit `songUrl: ""`, `songCredit: "Noch nicht hydratisiert"`, `acousticDescription`, `mnemonic` (Lautumschrift), `frequencyRangeKhz`.
- `learningMeta.difficulty` 1–5, `examTags` z. B. "BANU Bronze/Silber/Gold", "Uni-Grundpraktikum", "Jagdschein", "FFH-Gutachten".

## Wissenschaftliche Integrität
- Keine erfundenen Arten, Namen, Autoren. Im Zweifel eine andere, sicher bekannte Art wählen.
- Rote Liste Deutschland / BNatSchG / BArtSchV / FFH / VS-RL nach bestem Fachwissen (aktuelle bundesweite Listen),
  aber IMMER `"verification": { "taxonomy": "unverified", "conservation": "unverified" }` setzen – die Abgleichung gegen BfN erfolgt separat.
  Bei echter Unsicherheit zur RL-Kategorie: `"D"` nur, wenn das wirklich die Kategorie ist; sonst bestes Wissen + Hinweis in `verification.note`.
- Alle europäischen Vogelarten sind nach BNatSchG mindestens besonders geschützt.

## Ablauf
1. Datei schreiben (große Dateien in Teilen per Skript zusammenfügen ist ok).
2. `node scripts/check-data.ts <datei>.json` → 0 Fehler.
3. `NODE_USE_ENV_PROXY=1 node scripts/validate-taxa.ts <datei>.json` → jede Meldung prüfen und den Datensatz korrigieren
   (veraltetes Synonym → aktuellen Namen verwenden; Familie/Ordnung an GBIF angleichen). Wiederholen bis sauber
   oder verbleibende Meldungen begründet sind (z. B. GBIF-Backbone-Eigenheit).
4. Danach `NODE_USE_ENV_PROXY=1 node scripts/validate-taxa.ts <datei>.json --write` (setzt gbifKey).
5. NICHT committen, nichts außerhalb der eigenen Datei ändern.
