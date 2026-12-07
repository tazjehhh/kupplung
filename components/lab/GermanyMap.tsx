export const REGIONS = {
  nordsee: "Nordsee & Wattenmeer", ostsee: "Ostsee & Küste", tiefland: "Norddeutsches Tiefland",
  mittelgebirge: "Mittelgebirge", alpen: "Alpen & Alpenvorland",
} as const;
export type RegionId = keyof typeof REGIONS;

const OUTLINE = "M105 12 L150 38 L215 30 L262 68 L272 120 L255 180 L282 230 L256 290 L250 332 L202 372 L130 376 L100 350 L70 300 L50 250 L38 180 L46 130 L58 90 L70 50 L88 24 Z";

/** Schematische Naturraum-Karte (keine amtliche Grenzkarte). Hebt Verbreitungsregionen hervor. */
export function GermanyMap({ regions, size = 260 }: { regions: RegionId[]; size?: number }) {
  const on = (r: RegionId) => regions.includes(r);
  const fill = (r: RegionId) => (on(r) ? "var(--accent)" : "transparent");
  return (
    <svg viewBox="0 0 300 400" style={{ width: size, maxWidth: "100%", height: "auto" }} role="img"
      aria-label={`Verbreitung in Deutschland: ${regions.map((r) => REGIONS[r]).join(", ") || "keine Angabe"}`}>
      <defs><clipPath id="de"><path d={OUTLINE} /></clipPath></defs>
      <g clipPath="url(#de)">
        <rect x="0" y="0" width="300" height="400" fill="var(--surface)" />
        <rect x="0" y="0" width="300" height="145" fill={fill("tiefland")} opacity=".7" />
        <rect x="0" y="145" width="300" height="190" fill={fill("mittelgebirge")} opacity=".7" />
        <rect x="0" y="335" width="300" height="70" fill={fill("alpen")} opacity=".7" />
        <rect x="0" y="0" width="120" height="40" fill={fill("nordsee")} opacity=".9" />
        <rect x="120" y="0" width="180" height="60" fill={fill("ostsee")} opacity=".9" />
      </g>
      <path d={OUTLINE} fill="none" stroke="var(--ink)" strokeWidth="1.2" />
      {[145, 335].map((y) => <line key={y} x1="30" x2="290" y1={y} y2={y} stroke="var(--line)" strokeDasharray="3 3" clipPath="url(#de)" />)}
      <text x="8" y="394" fontSize="8" fill="var(--ink-soft)" className="mono">Schematisch · Naturräume</text>
    </svg>
  );
}
