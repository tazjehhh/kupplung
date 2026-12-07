import type { Species } from "@/lib/types";
import { RL_LABEL, rlColor, BNAT } from "@/lib/format";

export function RedListBadge({ s }: { s: Species }) {
  const c = s.conservation.redListGermany;
  return <span title={`Rote Liste D: ${RL_LABEL[c]}`} className="mono inline-flex items-center gap-1 rounded border px-1.5 text-[11px]"
    style={{ color: rlColor(c), borderColor: rlColor(c) }}>RL {c}</span>;
}
export function LegalBadges({ s }: { s: Species }) {
  const c = s.conservation;
  return (<span className="mono flex flex-wrap gap-1 text-[10px] text-soft">
    {c.bnatschgStatus !== "none" && <span className="rounded border border-line px-1.5">§ {BNAT[c.bnatschgStatus]}</span>}
    {c.ffhDirective.length > 0 && <span className="rounded border border-line px-1.5">FFH {c.ffhDirective.join("/")}</span>}
    {c.euBirdsDirective && <span className="rounded border border-line px-1.5">VS-RL I</span>}
  </span>);
}
