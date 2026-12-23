"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Seitenverhältnis des geladenen Fotos (bis dahin 4:3) – damit der Rahmen sich dem Foto anpasst statt umgekehrt. */
export function useRatio(src: string) {
  const [r, setR] = useState<{ src: string; ratio: number }>();
  const read = (el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth && r?.src !== src) setR({ src, ratio: el.naturalWidth / el.naturalHeight }); };
  return { ratio: r?.src === src ? r.ratio : 4 / 3, imgProps: { ref: read, onLoad: (e: React.SyntheticEvent<HTMLImageElement>) => read(e.currentTarget) } };
}
/** Rahmen im Seitenverhältnis des Fotos: volle Breite, höchstens `maxSvh` der Bildschirmhöhe, nie beschnitten. */
export const frameStyle = (ratio: number, maxSvh: number) => ({ aspectRatio: ratio, width: `min(100%, calc(${maxSvh}svh * ${ratio}))`, marginInline: "auto" });

/** Foto, immer vollständig sichtbar; Antippen öffnet es bildschirmfüllend. */
export function Photo({ src, alt, maxSvh = 46 }: { src: string; alt: string; maxSvh?: number }) {
  const { ratio, imgProps } = useRatio(src);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Foto vergrößern" className="card block cursor-zoom-in overflow-hidden p-0" style={frameStyle(ratio, maxSvh)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={src} {...imgProps} src={src} alt={alt} className="h-full w-full object-contain" />
      </button>
      {open && <FullPhoto src={src} alt={alt} ratio={ratio} onClose={() => setOpen(false)} />}
    </>);
}

const ZOOM = 2.5;
/** Vollbild: Antippen vergrößert an der getippten Stelle, Wischen verschiebt, erneutes Antippen verkleinert. */
function FullPhoto({ src, alt, ratio, onClose }: { src: string; alt: string; ratio: number; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null), box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  useEffect(() => { const b = box.current; if (at && b) b.scrollTo(at.x * b.scrollWidth - b.clientWidth / 2, at.y * b.scrollHeight - b.clientHeight / 2); }, [at]);
  const z = at ? ZOOM : 1;
  return (
    <dialog ref={dlg} onClose={onClose} onKeyDown={(e) => e.stopPropagation()} aria-label="Foto" className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0">
      <div ref={box} className="flex h-full w-full overflow-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="m-auto block max-w-none shrink-0" style={{ width: `calc(min(100vw, 100dvh * ${ratio}) * ${z})`, cursor: at ? "zoom-out" : "zoom-in" }}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(at ? null : { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); }} />
      </div>
      <button type="button" onClick={() => dlg.current?.close()} aria-label="Schließen" className="fixed right-3 top-3 grid size-12 place-items-center rounded-full bg-black/60 text-white"><X size={22} strokeWidth={1.5} aria-hidden /></button>
    </dialog>);
}
