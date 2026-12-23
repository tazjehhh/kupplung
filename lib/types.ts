export type GroupId =
  | "plants" | "mammals" | "amphibians" | "reptiles" | "birds" | "arthropods" | "fish"
  | "lampreys" | "mollusks" | "annelids" | "cnidarians" | "platyhelminthes" | "echinoderms" | "fungi";

export type RedList = "0" | "1" | "2" | "3" | "G" | "R" | "V" | "*" | "D" | "nb" | "♦";

export interface MediaAsset {
  url: string; thumbnailUrl?: string; caption: string;
  sexOrStage?: "male" | "female" | "juvenile" | "larva" | "breeding" | "non_breeding" | "habitus" | "detail";
  license: string; attribution: string;
  /** Lage des Motivs in Prozent (x, y), falls es nicht in der Bildmitte liegt – für beschnittene Vorschaubilder. */
  focus?: [number, number];
  sourceApi: "wikimedia" | "inaturalist" | "gbif" | "local_svg";
}

export interface Hotspot { xPercent: number; yPercent: number; label: string; traitExplanation: string }

export interface Stage {
  stageName: string; description: string; keyTraits: string[]; seasonMonths?: number[];
  imageUrl?: string; imageCredit?: string;
}

export interface Species {
  id: string; catalogNumber: string; group: GroupId;
  names: { german: string; germanAliases?: string[]; scientific: string; authorYear: string;
    synonyms?: string[]; english?: string; etymology?: string };
  taxonomy: { domain: string; kingdom: string; phylum: string; subphylum?: string; class: string;
    order: string; family: string; genus: string; species: string };
  identification: {
    summary: string; keyDiagnosticTraits: string[];
    measurements: { lengthCm?: [number, number]; wingspanCm?: [number, number]; heightCm?: [number, number];
      weightGrams?: [number, number]; scaleReference: "coin" | "matchstick" | "hand" | "foot" | "human" };
    sexualDimorphism: { hasDimorphism: boolean; summary?: string; maleTraits?: string[]; femaleTraits?: string[] };
    developmentalStages: { hasDistinctStages: boolean;
      stageType?: "larva_pupa" | "tadpole_spawn" | "juvenile_plumage" | "nymph" | "ammocoete" | "seedling_winter" | "juvenile_coat" | "polyp_medusa";
      stages: Stage[] };
    confusionSpecies: Array<{ speciesId?: string; speciesName: string; distinctionCriteria: string }>;
    /** Sicher mit bloßem Auge bestimmbar bis … (fehlt = Art). Bei "genus"/"family" fragt das Quiz nur diese Stufe ab. */
    fieldId?: { level: "species" | "genus" | "family"; note: string };
    /** Merkmale, die nur mit Lupe/Binokular/Präparat sichtbar sind – getrennt von keyDiagnosticTraits (bloßes Auge). */
    loupeTraits?: string[];
    taxonSpecificData?: {
      floralFormula?: string; ellenbergIndicators?: { L?: number; T?: number; F?: number; R?: number; N?: number };
      toxicity?: "none" | "mild" | "toxic" | "deadly"; dentalFormula?: string; tracksAndSigns?: string;
      fishZone?: string; migrationStatus?: "resident" | "short_distance" | "long_distance" | "winter_guest";
      activityPattern?: "diurnal" | "nocturnal" | "crepuscular" | "cathemeral";
    };
  };
  ecology: { habitats: string[]; distributionGermany: string; distributionRegions: string[];
    /** Bei Pflanzen nur, wenn es vom Üblichen abweicht (Karnivorie, Mykorrhiza …). */
    phenologyMonths: number[]; dietOrNutrition?: string; ecologicalRole: string };
  conservation: {
    redListGermany: RedList; redListTrend?: "decreasing" | "stable" | "increasing" | "unknown";
    bnatschgStatus: "none" | "besonders_geschuetzt" | "streng_geschuetzt"; bartschv: boolean;
    ffhDirective: Array<"II" | "IV" | "V">; euBirdsDirective: boolean;
    citesAppendix?: "I" | "II" | "III" | null; specialLaws?: string[]; legalSummary: string;
  };
  /** Medien werden von scripts/hydrate-media (Phase 2) befüllt; bis dahin leer – keine Dummy-URLs. */
  media: { primaryImage?: MediaAsset; maleImage?: MediaAsset; femaleImage?: MediaAsset;
    juvenileOrLarvaImages?: MediaAsset[];
    detailImages?: Array<MediaAsset & { detailLabel: string; hotspots?: Hotspot[] }>;
    customSvgDiagramId?: string };
  audio?: { songUrl: string; songCredit: string; callUrl?: string; mnemonic?: string;
    acousticDescription: string; frequencyRangeKhz?: [number, number] };
  /** Herkunft & Prüfstatus der Angaben (wissenschaftliche Integrität). */
  verification?: {
    taxonomy: "gbif" | "unverified"; gbifKey?: number; gbifAcceptedName?: string;
    conservation: "bfn_checked" | "unverified"; note?: string;
  };
  learningMeta: { difficulty: 1 | 2 | 3 | 4 | 5; examTags: string[]; mnemonicTip?: string };
}

export type Rating = 1 | 2 | 3 | 4; // Nochmal / Schwer / Gut / Leicht
export type CardTemplate = "photo→name" | "german→latin" | "traits→name" | "audio→name" | "taxonomy" | "legal";

export interface FSRSState {
  due: number; stability: number; difficulty: number; elapsedDays: number; scheduledDays: number;
  reps: number; lapses: number; state: 0 | 1 | 2 | 3; lastReview?: number;
}
export interface Flashcard {
  id: string; speciesId: string; deckId: string; template: CardTemplate;
  front?: string; back?: string; custom?: boolean; fsrs: FSRSState;
}
export interface Deck { id: string; name: string; speciesIds: string[]; createdAt: number }
export interface QuizAnswer { speciesId: string; given: string; correct: boolean; modality: "visual" | "acoustic" | "text" | "taxonomy" | "legal"; ms: number }
export interface QuizSession { id: string; mode: string; startedAt: number; answers: QuizAnswer[] }
export interface FieldNote { id: string; speciesId: string; kind: "mnemonic" | "sighting" | "note"; text: string;
  date: number; place?: string; biotope?: string }

export const GROUPS: Record<GroupId, { label: string; latin: string; target: number }> = {
  plants: { label: "Pflanzen", latin: "Plantae", target: 100 },
  mammals: { label: "Säugetiere", latin: "Mammalia", target: 100 },
  amphibians: { label: "Amphibien", latin: "Amphibia", target: 21 },
  reptiles: { label: "Reptilien", latin: "Reptilia", target: 14 },
  birds: { label: "Vögel", latin: "Aves", target: 100 },
  arthropods: { label: "Arthropoden", latin: "Arthropoda", target: 150 },
  fish: { label: "Fische", latin: "Actinopterygii / Chondrichthyes", target: 50 },
  lampreys: { label: "Neunaugen", latin: "Petromyzontiformes", target: 3 },
  mollusks: { label: "Mollusken", latin: "Mollusca", target: 50 },
  annelids: { label: "Ringelwürmer", latin: "Annelida", target: 10 },
  cnidarians: { label: "Nesseltiere", latin: "Cnidaria", target: 10 },
  platyhelminthes: { label: "Plattwürmer", latin: "Platyhelminthes", target: 5 },
  echinoderms: { label: "Stachelhäuter", latin: "Echinodermata", target: 5 },
  fungi: { label: "Pilze", latin: "Fungi", target: 30 },
};
