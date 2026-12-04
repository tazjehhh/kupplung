/** Kuratierte dichotome Bestimmungsschlüssel (vereinfacht, für adulte Tiere). Ziel: speciesId oder nächster Schritt. */
export interface KeyStep { id: string; a: { text: string; to: string }; b: { text: string; to: string } }
export interface DichotomousKey { id: string; title: string; scope: string; start: string; steps: KeyStep[] }

const S = (id: string, a: string, ta: string, b: string, tb: string): KeyStep => ({ id, a: { text: a, to: ta }, b: { text: b, to: tb } });

export const KEYS: DichotomousKey[] = [{
  id: "anura", title: "Froschlurche Deutschlands", scope: "Adulte Tiere · vereinfachter Lernschlüssel", start: "1",
  steps: [
    S("1", "Pupille senkrecht spaltförmig", "2", "Pupille nicht senkrecht (waagerecht-oval, rund oder herz-/dreieckförmig)", "3"),
    S("2", "Hinterfuß mit großem, scharfkantigem, hornigem Fersenhöcker (Grabschaufel); Haut weitgehend glatt", "DE-AMP-011",
      "Kein großer Grabhöcker; kleine, warzige Kröte, ♂ trägt zur Brutzeit oft Laichschnüre um die Hinterbeine", "DE-AMP-010"),
    S("3", "Pupille herz- bis dreieckförmig; Bauchseite grell gelb/orange oder rot mit schwarzer Zeichnung", "4", "Pupille waagerecht-oval", "5"),
    S("4", "Bauch gelb bis orange mit grauschwarzen Flecken; Finger- und Zehenspitzen gelb", "DE-AMP-008",
      "Bauch orangerot bis rot auf schwarzem Grund mit weißen Punkten; Finger- und Zehenspitzen dunkel", "DE-AMP-009"),
    S("5", "Finger und Zehen mit Haftscheiben; Oberseite meist leuchtend grün mit dunklem Flankenstreif", "DE-AMP-015", "Ohne Haftscheiben", "6"),
    S("6", "Haut stark warzig, deutliche Ohrdrüsen (Parotiden); kurze Hinterbeine, eher schreitend", "7",
      "Haut überwiegend glatt mit Rückendrüsenleisten; lange Sprungbeine", "9"),
    S("7", "Rücken mit schmaler gelber Mittellinie; Parotiden etwa parallel", "DE-AMP-013", "Ohne gelbe Rückenlinie", "8"),
    S("8", "Oberseite hell mit scharf begrenzten grünen Flecken", "DE-AMP-014",
      "Oberseite einfarbig braun bis rötlich; Iris kupferrot; Parotiden schräg nach hinten auseinanderlaufend", "DE-AMP-012"),
    S("9", "Oberseite grün bis braungrün; Augen hoch und nah beieinander; ohne dunklen Schläfenfleck (Wasserfrösche)", "10",
      "Oberseite braun; deutlicher dunkler Schläfenfleck vom Auge über das Trommelfell (Braunfrösche)", "11"),
    S("10", "Fersenhöcker groß, hoch und halbkreisförmig; kleine Art, ♂ mit weißlichen Schallblasen", "DE-AMP-019", "Fersenhöcker flacher und kleiner", "12"),
    S("12", "Schallblasen dunkelgrau; Fersenhöcker sehr klein und flach; große, oft olivbraune Tiere", "DE-AMP-021",
      "Schallblasen weißlich bis hellgrau; Fersenhöcker mittelgroß; Merkmale intermediär (Hybridform)", "DE-AMP-020"),
    S("11", "Schnauze stumpf gerundet; Trommelfell deutlich kleiner als das Auge und vom Auge entfernt; Bauch oft gefleckt", "DE-AMP-016", "Schnauze zugespitzt", "13"),
    S("13", "Hinterbeine sehr lang: nach vorn angelegt reicht das Fersengelenk deutlich über die Schnauzenspitze; Trommelfell fast augengroß und nah am Auge", "DE-AMP-018",
      "Hinterbeine kürzer; Fersenhöcker hart, groß und seitlich zusammengedrückt; Bauch ungefleckt; ♂ zur Laichzeit blau", "DE-AMP-017"),
  ],
}];

export const isSpecies = (to: string) => to.startsWith("DE-");
