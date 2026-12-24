import { InstallHint } from "@/components/shell/InstallHint";
import { TodayCard } from "@/components/learn/TodayCard";

export default function Home() {
  return <div className="mx-auto max-w-xl space-y-6"><h1 className="sr-only">Lernen</h1><TodayCard /><InstallHint /></div>;
}
