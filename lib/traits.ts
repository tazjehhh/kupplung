/** Ordnet ein Schlüsselmerkmal ein: Zur Bestimmung zählt zuerst, was man am Körper sieht. */
export type TraitKind = "body" | "size" | "voice" | "behaviour";
const SIZE = /^\W*(?:(?:ca\.|bis|etwa|Spannweite|Länge|Höhe)\s*)*\d[\d,.–\- ]*(?:cm|mm|m|kg|g)(?: (?:lang|hoch|groß))?\W*$/i;
const VOICE = /^(?:Ruf|Gesang|Singt|Laut schmetternd|Trommelwirbel|Schmetternd|Gedehntes „|Hartes „|Tiefes, sonores „)|(?:\bRufe?|ruf|-Rufen?|Triller|Rufrepertoire|Balzgeräusch|Lachen)\b/;
const BEHAVIOUR = /^(?:Taucht|Gründelt|Schwanzzucken|Rüttelflug|Stoßtauchen|Klettert|Gesellig|Langstreckenzieher|Jagt|Lebt|Baut|Nest|Brütet|Sitzt|Läuft|Tagsüber|Nachtaktiv|Flug:|Wellenförmiger Flug|Zerschlägt)/i;
export const traitKind = (t: string): TraitKind => (SIZE.test(t) ? "size" : VOICE.test(t) ? "voice" : BEHAVIOUR.test(t) ? "behaviour" : "body");
