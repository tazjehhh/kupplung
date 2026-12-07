"use client";
import { useEffect, useState } from "react";

type Theme = "herbarium" | "nachtlabor";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("herbarium");
  useEffect(() => {
    const saved = localStorage.getItem("nk-theme") as Theme | null;
    const t = saved ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "nachtlabor" : "herbarium");
    setTheme(t); document.documentElement.dataset.theme = t;
  }, []);
  const flip = () => {
    const t: Theme = theme === "herbarium" ? "nachtlabor" : "herbarium";
    setTheme(t); document.documentElement.dataset.theme = t; localStorage.setItem("nk-theme", t);
  };
  const night = theme === "nachtlabor";
  return (
    <button role="switch" aria-checked={night} onClick={flip} aria-label="Nachtlabor-Modus"
      className="mono flex min-h-11 items-center gap-2 text-xs text-soft">
      <span className="hidden sm:inline">{night ? "Nacht" : "Tag"}</span>
      <span className="relative h-5 w-10 rounded-full border border-line bg-bg">
        <span className="absolute top-0.5 h-3.5 w-4 rounded-full bg-accent transition-[left] duration-150"
          style={{ left: night ? "1.35rem" : "0.2rem" }} />
      </span>
    </button>
  );
}
