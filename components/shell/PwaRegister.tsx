"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BASE } from "@/lib/media";

/** Registriert den Service Worker (nur Produktion) und die globale Suche per „/“. */
export function PwaRegister() {
  const router = useRouter();
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register(`${BASE}/sw.js`);
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      e.preventDefault(); const box = document.querySelector<HTMLInputElement>('input[aria-label="Volltextsuche"]');
      if (box) box.focus(); else router.push("/archiv?fokus=1");
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [router]);
  return null;
}
/** Medien vorab in den Offline-Cache laden. */
export function precacheMedia(urls: string[]) {
  navigator.serviceWorker?.controller?.postMessage({ type: "precache", urls });
}
