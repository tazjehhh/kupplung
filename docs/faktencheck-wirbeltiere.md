# Faktencheck Wirbeltiere (Säugetiere, Vögel, Amphibien, Reptilien, Fische, Neunaugen)

Geprüft wurden alle 288 Arten in `mammals.json`, `birds.json`, `amphibians.json`,
`reptiles.json`, `fish.json` und `lampreys.json` (Bestimmungsmerkmale, Geschlechtsdimorphismus,
Maße, Verwechslungsarten, Lebensraum/Nahrung/Phänologie, Regionen, Taxonomie, Schreibweise,
Merkhilfen, Sprache). Geändert wurden nur eindeutige Fehler; `media`, `audio`-URLs,
`verification` sowie Rote-Liste-/Schutzfelder blieben unberührt.

Vorher → nachher je Art-ID:

## Säugetiere
- **DE-MAM-005 (Alpenspitzmaus)**: Grammatik „Großer, fast einfarbig schiefergrauer Rotzahnspitzmaus“ → „Große, fast einfarbig schiefergraue Rotzahnspitzmaus“.
- **DE-MAM-039 (Sibirisches Streifenhörnchen)**: Zahnformel `1.0.1.3/1.0.1.3 = 20` → `1.0.2.3/1.0.1.3 = 22` (Tamias hat im Oberkiefer zwei Prämolaren).
- **DE-MAM-056 (Waldmaus)**: „Langschwänzige Springmaus“ (falsche Zuordnung, Springmäuse sind Dipodidae) → „Langschwänzige Maus“.
- **DE-MAM-069 (Wolf)**: Dimorphismus „Männchen deutlich größer … bis ca. 1,5–2× schwerer“ (stark übertrieben) → „Rüden etwas größer und schwerer“, „ca. 20–30 % schwerer“.
- **DE-MAM-090 (Reh)**: Merkhilfe „Bock ohne Wedel, Ricke mit ‚Schürze‘“ (irreführend: Rehe tragen beidseits keinen Wedel) → „Bock mit Pinsel, Ricke mit ‚Schürze‘“.

## Vögel
- **DE-AVE-034 (Dohle)**: Zusammenfassung „hellblauer Iris“ (widersprach dem Merkmal „hellgraue bis weiße Iris“) → „heller Iris“.
- **DE-AVE-062 (Uhu)**: „Größte Eule der Welt“ (falsch, z. B. ist der Riesenfischuhu größer) → „Größte Eule Europas“.

## Amphibien
- **DE-AMP-001 (Feuersalamander)**: Grammatik „in Quellbächen und Kolke ab“ → „in Quellbäche und Kolke ab“.
- **DE-AMP-012 (Erdkröte)**: Grammatik „läuft eher als zu springen“ → „läuft eher, statt zu springen“.

## Reptilien
- **DE-REP-005 (Mauereidechse)**: Grammatik „mit kurzen Schwanz“ → „mit kurzem Schwanz“ (Verwechslungsart Zauneidechse).
- **DE-REP-013 (Kreuzotter)**: Merkmal „Kopf mit kleinen Schuppen, X-Fleck“ (falsch; die Kreuzotter hat große Kopfschilder, kleine Schuppen sind für die Aspisviper typisch) → „Kopfoberseite mit großen Kopfschildern, X-/V-förmige Nackenzeichnung“.

## Fische
- **DE-FIS-050 (Seeskorpion)**: Unterscheidung zum Seebull „hat eine Bartel am Maulwinkel“ (Seebull hat keine Barteln) → „ist kleiner (bis ca. 20 cm) und hat einen auffallend langen oberen Kiemendeckeldorn“.

## Neunaugen
- Keine Korrekturen nötig.

## Hinweise zu nicht geänderten Punkten
- Mehrere Angaben sind plausibel, aber ohne Primärquelle nicht eindeutig zu belegen und wurden bewusst nicht angefasst, u. a. Sattelform der Großen Hufeisennase (DE-MAM-012), Kinnfleck des Alpenlangohrs (DE-MAM-037), Halsband der Waldeidechse (DE-REP-004), Alias „Knurrhahn“ beim Seeskorpion (DE-FIS-050), Verwechslungsart Biber beim Alpenmurmeltier (DE-MAM-040).
- Rote-Liste-, FFH-, BNatSchG-Angaben und das `verification`-Feld wurden nicht geprüft (offizielle Quellen nötig).
