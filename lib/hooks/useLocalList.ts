"use client";
import { useCallback, useEffect, useState } from "react";

/** Kleine, tab-übergreifend synchronisierte Liste in localStorage (z. B. Leuchttisch-Pins). */
export function useLocalList(key: string, max = Infinity) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const read = () => { try { setList(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { setList([]); } };
    read(); const on = (e: StorageEvent | Event) => { if (!("key" in e) || e.key === key) read(); };
    addEventListener("storage", on); addEventListener(`ll:${key}`, on);
    return () => { removeEventListener("storage", on); removeEventListener(`ll:${key}`, on); };
  }, [key]);
  const write = useCallback((next: string[]) => { localStorage.setItem(key, JSON.stringify(next)); setList(next); dispatchEvent(new Event(`ll:${key}`)); }, [key]);
  const toggle = useCallback((id: string) => {
    const cur: string[] = JSON.parse(localStorage.getItem(key) ?? "[]");
    write(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-max));
  }, [key, max, write]);
  return { list, toggle, set: write };
}
export const useLightbox = () => useLocalList("nk-leuchttisch", 4);
