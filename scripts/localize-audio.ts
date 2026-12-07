// Downloads xeno-canto recordings, transcodes (25 s, mono, 64 kbps MP3) into public/audio/
// and rewrites audio.songUrl / audio.callUrl to relative paths.
import { existsSync, mkdirSync, writeFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadAll, save, UA, sleep } from "./common.ts";

const run = promisify(execFile);
const OUT = join(import.meta.dirname, "..", "public", "audio");
const TMP = join(import.meta.dirname, "..", ".audio-tmp");
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

async function download(url: string, tries = 4): Promise<Buffer> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      if (i >= tries || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`${r.status} ${url}`);
    } catch (e) {
      if (i >= tries) throw e;
    }
    await sleep(1000 * 2 ** i);
  }
}

async function localize(id: string, url: string, suffix: string): Promise<string> {
  const name = `${id}${suffix}.mp3`;
  const dest = join(OUT, name);
  if (!existsSync(dest) || statSync(dest).size === 0) {
    const src = join(TMP, `${id}${suffix}.src`);
    writeFileSync(src, await download(url));
    try {
      await run("/usr/bin/ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-t", "25", "-ac", "1", "-b:a", "64k", "-map_metadata", "-1", dest]);
    } catch (e) { rmSync(dest, { force: true }); throw e; } finally { rmSync(src, { force: true }); }
  }
  return `audio/${name}`;
}

const all = loadAll();
const jobs: Array<() => Promise<void>> = [];
let ok = 0, fail = 0;
for (const { file, list } of all) {
  for (const sp of list) {
    const a = sp.audio;
    if (!a) continue;
    for (const [key, suffix] of [["songUrl", ""], ["callUrl", "-call"]] as const) {
      const u = a[key];
      if (typeof u !== "string" || !/^https:\/\//.test(u)) continue;
      jobs.push(async () => {
        try {
          a[key] = await localize(sp.id, u, suffix);
          save(file, list); // sync write, safe across concurrent jobs
          ok++;
        } catch (e) { fail++; console.error(`FAIL ${sp.id}${suffix}: ${(e as Error).message}`); }
      });
    }
  }
}
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) await jobs[next++]!(); }));
rmSync(TMP, { recursive: true, force: true });
console.log(`done: ${ok} ok, ${fail} failed, ${jobs.length} total`);
