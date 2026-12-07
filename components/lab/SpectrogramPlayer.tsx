"use client";
import { Play, Pause } from "lucide-react";
import { audioSrc } from "@/lib/media";
import { useEffect, useRef, useState } from "react";
import { spectrogram, binToKhz } from "@/lib/lab";

const FFT = 1024, HOP = 256, MAX_KHZ = 10;

/** Bioakustik-Labor: Sonagramm (Frequenz/Zeit) + Playhead, Tempo 0.5–1×, Tonhöhe erhalten oder absenken, Loop per Ziehen. */
export function SpectrogramPlayer({ src: rawSrc, mnemonic, label }: { src: string; mnemonic?: string; label: string }) {
  const src = audioSrc(rawSrc);
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const meta = useRef({ frames: 0, dur: 0 });
  const [rate, setRate] = useState(1);
  const [keepPitch, setKeepPitch] = useState(true);
  const [loop, setLoop] = useState<[number, number] | null>(null);
  const [t, setT] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const buf = await (await fetch(src)).arrayBuffer();
        const ctx = new AudioContext();
        const ab = await ctx.decodeAudioData(buf); void ctx.close();
        if (dead) return;
        const frames = spectrogram(ab.getChannelData(0), FFT, HOP);
        const c = canvas.current!; const maxBin = Math.floor((MAX_KHZ * 1000 * FFT) / ab.sampleRate);
        c.width = frames.length; c.height = maxBin;
        const g = c.getContext("2d")!; const img = g.createImageData(frames.length, maxBin);
        frames.forEach((f, x) => { for (let b = 0; b < maxBin; b++) {
          const v = f[b]!, y = maxBin - 1 - b, i = (y * frames.length + x) * 4;
          img.data[i] = 20 + 235 * v * v; img.data[i + 1] = 40 + 190 * v; img.data[i + 2] = 60 + 140 * v; img.data[i + 3] = 255; } });
        g.putImageData(img, 0, 0); meta.current = { frames: frames.length, dur: ab.duration }; setDuration(ab.duration);
        void binToKhz;
      } catch { if (!dead) setErr("Audio konnte nicht dekodiert werden."); }
    })();
    return () => { dead = true; };
  }, [src]);

  useEffect(() => {
    const a = audio.current; if (!a) return;
    a.playbackRate = rate; a.preservesPitch = keepPitch;
  }, [rate, keepPitch]);

  useEffect(() => {
    let raf = 0;
    const tick = () => { const a = audio.current;
      if (a) { if (loop && a.currentTime >= loop[1]) a.currentTime = loop[0]; setT(a.currentTime); }
      raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [loop]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === "a" || e.key === "A") && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { const el = audio.current; if (el) { if (el.paused) void el.play(); else el.pause(); } } };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, []);
  const secAt = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (meta.current.dur || 0); };
  const toggle = () => { const a = audio.current!; if (a.paused) { void a.play(); } else a.pause(); };
  const dur = duration || 1;

  return (
    <section aria-label={`Bioakustik ${label}`} className="card p-3">
      <div className="relative cursor-crosshair" style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => { drag.current = secAt(e); setLoop(null); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current != null) { const s = secAt(e); setLoop([Math.min(drag.current, s), Math.max(drag.current, s)]); } }}
        onPointerUp={(e) => { const s = secAt(e);
          if (drag.current != null && Math.abs(s - drag.current) < 0.05) { setLoop(null); audio.current!.currentTime = s; }
          else if (loop) audio.current!.currentTime = loop[0];
          drag.current = null; }}>
        <canvas ref={canvas} className="h-40 w-full bg-primary" style={{ imageRendering: "auto" }} />
        {loop && <div className="absolute inset-y-0 border-x border-accent bg-accent/20" style={{ left: `${(loop[0] / dur) * 100}%`, width: `${((loop[1] - loop[0]) / dur) * 100}%` }} />}
        <div className="absolute inset-y-0 w-px bg-accent" style={{ left: `${(t / dur) * 100}%` }} />
        {[0, 2, 4, 6, 8, 10].map((k) => <span key={k} className="mono absolute left-1 text-[9px] text-white/70" style={{ top: `${100 - (k / MAX_KHZ) * 100}%` }}>{k}k</span>)}
      </div>
      <audio ref={audio} src={src} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <div className="mono mt-2 flex flex-wrap items-center gap-3 text-xs">
        <button onClick={toggle} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-line px-3 py-1" aria-label={playing ? "Pause" : "Abspielen"}>{playing ? <Pause size={16} strokeWidth={1.5} aria-hidden /> : <Play size={16} strokeWidth={1.5} aria-hidden />}<span className="hidden md:inline">[A]</span></button>
        {[0.5, 0.75, 1].map((r) => <button key={r} aria-pressed={rate === r} onClick={() => setRate(r)} className={`min-h-11 rounded-lg min-w-11 border px-2 py-1 ${rate === r ? "border-accent text-accent" : "border-line"}`}>{r}×</button>)}
        <label className="flex min-h-11 items-center gap-1"><input type="checkbox" checked={keepPitch} onChange={(e) => setKeepPitch(e.target.checked)} />Tonhöhe halten</label>
        {loop && <button onClick={() => setLoop(null)} className="min-h-11 underline">Loop löschen</button>}
        <span className="text-soft">{t.toFixed(1)} / {duration.toFixed(1)} s · Strophe ziehen = Loop</span>
      </div>
      {mnemonic && <p className="latin mt-2 text-soft">„{mnemonic}“</p>}
      {err && <p role="alert" className="text-sm" style={{ color: "var(--rl1)" }}>{err}</p>}
    </section>
  );
}
