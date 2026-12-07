"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BASE } from "@/lib/media";

/** Registriert den Service Worker (nur Produktion) und die globale Suche per „/“. */
export function PwaRegister() {
  const router = useRouter();
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      // Neue Version installiert → einmal neu laden, damit niemand auf einem alten Stand hängen bleibt
      const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
      void navigator.serviceWorker.register(`${BASE}/sw.js`, { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
    }
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      e.preventDefault(); const box = document.querySelector<HTMLInputElement>('input[aria-label="Volltextsuche"]');
      if (box) box.focus(); else router.push("/arten/?fokus=1");
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [router]);
  return null;
}
