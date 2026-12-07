import Link from "next/link";
import { GROUPS, type GroupId } from "@/lib/types";
import { ALL_SPECIES, countByGroup } from "@/lib/species";
import { OfflineAll } from "@/components/shell/OfflineAll";
import { InstallHint } from "@/components/shell/InstallHint";

const MAIN = [
  { href: "/karteikarten", icon: "🗂", title: "Lernen", text: "Karteikarten mit Foto, Merkmalen und Stimme – die App merkt sich, was du schon kannst." },
  { href: "/quiz", icon: "❓", title: "Quiz spielen", text: "Erkennst du die Art? Bilder, Vogelstimmen, Hinweise – mit Punkten." },
  { href: "/archiv", icon: "🔎", title: "Arten ansehen", text: "Alle Arten mit Fotos, Steckbrief und Verwechslungsgefahr durchstöbern." },
] as const;
const MORE = [
  { href: "/leuchttisch", title: "Vergleichen", text: "Bis zu 4 Arten nebeneinander legen" },
  { href: "/baum", title: "Stammbaum", text: "Wer ist mit wem verwandt?" },
  { href: "/tagebuch", title: "Tagebuch", text: "Eigene Notizen und Sichtungen" },
] as const;

export default function Home() {
  const counts = countByGroup(ALL_SPECIES);
  return (
    <div className="space-y-8">
      <section>
        <h1 className="font-display text-4xl font-semibold text-primary md:text-5xl">Hallo! 🌿</h1>
        <p className="mt-2 max-w-2xl text-soft">Lerne {ALL_SPECIES.length} Tier- und Pflanzenarten Deutschlands kennen. Was möchtest du tun?</p>
      </section>
      <InstallHint />
      <section className="grid gap-3 md:grid-cols-3" aria-label="Hauptfunktionen">
        {MAIN.map((m) => (
          <Link key={m.href} href={m.href} className="card flex items-center gap-4 p-4 hover:border-accent active:scale-[.99]">
            <span className="text-4xl" aria-hidden>{m.icon}</span>
            <span><span className="font-display block text-2xl text-primary">{m.title}</span><span className="text-sm text-soft">{m.text}</span></span>
          </Link>))}
      </section>
      <section aria-label="Organismengruppen">
        <h2 className="font-display mb-2 text-2xl text-primary">Nach Gruppe stöbern</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {(Object.keys(GROUPS) as GroupId[]).filter((g) => counts[g]).map((g) => (
            <Link key={g} href={`/archiv/?g=${g}`} className="card flex min-h-16 flex-col justify-center px-3 py-2 hover:border-accent">
              <span className="font-display text-lg leading-tight text-primary">{GROUPS[g].label}</span>
              <span className="mono text-[11px] text-soft">{counts[g]} Arten</span>
            </Link>))}
        </div>
      </section>
      <section aria-label="Weitere Werkzeuge">
        <h2 className="font-display mb-2 text-2xl text-primary">Weitere Werkzeuge</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {MORE.map((m) => (
            <Link key={m.href} href={m.href} className="card min-h-20 p-3 hover:border-accent">
              <span className="font-display block text-lg text-primary">{m.title}</span><span className="text-xs text-soft">{m.text}</span>
            </Link>))}
        </div>
      </section>
      <OfflineAll />
    </div>
  );
}
