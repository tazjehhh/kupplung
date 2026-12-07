import { ALL_SPECIES } from "@/lib/species";
import { InstallHint } from "@/components/shell/InstallHint";
import { TodayCard } from "@/components/learn/TodayCard";

export default function Home() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-display text-4xl font-semibold text-primary md:text-5xl">Hallo! 🌿</h1>
        <p className="mt-2 max-w-2xl text-soft">Lerne {ALL_SPECIES.length} Tier- und Pflanzenarten Deutschlands kennen – ein paar Minuten am Tag reichen.</p>
      </section>
      <TodayCard />
      <InstallHint />
    </div>
  );
}
