import { ALL_SPECIES } from "@/lib/species";
import { InstallHint } from "@/components/shell/InstallHint";
import { TodayCard } from "@/components/learn/TodayCard";

const GROUP_COUNT = new Set(ALL_SPECIES.map((s) => s.group)).size;

export default function Home() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-display text-4xl font-medium leading-tight text-primary md:text-5xl">Artenkenntnis Deutschland</h1>
        <p className="mt-2 max-w-xl text-soft">{ALL_SPECIES.length} Arten aus {GROUP_COUNT} Organismengruppen, mit verteilter Wiederholung</p>
      </section>
      <TodayCard />
      <InstallHint />
    </div>
  );
}
