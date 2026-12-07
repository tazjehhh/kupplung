import { ALL_SPECIES } from "@/lib/species";
import { InstallHint } from "@/components/shell/InstallHint";
import { TodayCard } from "@/components/learn/TodayCard";

export default function Home() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-display text-4xl font-medium leading-tight text-primary md:text-5xl">Draußen erkennen, was da wächst und singt</h1>
        <p className="mt-2 max-w-xl text-soft">{ALL_SPECIES.length} Tier- und Pflanzenarten Deutschlands, ein paar Minuten am Tag</p>
      </section>
      <TodayCard />
      <InstallHint />
    </div>
  );
}
