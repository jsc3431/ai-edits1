import { pi } from "@/lib/pi";
import type { Project } from "./types";

export interface WorkMeta {
  id: string;
  name: string;
  updatedAt: number;
}

export interface Profile {
  email: string;
  pwHash: string;
  salt: string;
}

export interface Stats {
  works: number;
  ai: number;
  scans: number;
  exports: number;
  instruments: Record<string, number>;
  rhythms: Record<string, number>;
  days: Record<string, number>;
}

const WRITE_GAP_MS = 2300;
const WORK_MAX_CHARS = 60_000;
let chain: Promise<unknown> = Promise.resolve();
let lastWrite = 0;

function queueSet(key: string, blob: Record<string, unknown>): Promise<void> {
  const job = chain.then(async () => {
    const wait = lastWrite + WRITE_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await pi.userState.set(key, blob);
        lastWrite = Date.now();
        return;
      } catch (e) {
        lastWrite = Date.now();
        if (attempt === 2) throw e;
        await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
      }
    }
  });
  chain = job.catch(() => undefined);
  return job;
}

const workKey = (id: string) => `work-${id.toLowerCase().replace(/[^a-z0-9]/g, "")}`.slice(0, 60);

export async function loadIndex(): Promise<WorkMeta[]> {
  const rec = await pi.userState.get("index");
  return ((rec?.blob as { list?: WorkMeta[] } | undefined)?.list ?? []).slice();
}

export async function saveWork(p: Project): Promise<WorkMeta[]> {
  const list = await loadIndex();
  const exists = list.some((w) => w.id === p.id);
  if (!exists && list.length >= 50) throw new Error("作品數量已達上限（50 首），請先刪除舊作品");
  const saved = { ...p, updatedAt: Date.now() };
  // 帳號儲存每筆上限 64 KB，12 軌的作品未壓縮很容易超過，所以壓縮後再存
  const packed = await encodeShare(saved);
  if (packed.length > WORK_MAX_CHARS) {
    throw new Error("這首作品太大，超過帳號儲存的單筆上限，請先刪減一部分小節再儲存");
  }
  try {
    await queueSet(workKey(p.id), { v: 2, z: packed });
  } catch (e) {
    throw new Error(
      `儲存失敗，可能是帳號儲存空間已滿，請刪除不用的舊作品後再試（${e instanceof Error ? e.message : "未知錯誤"}）`,
    );
  }
  const nextList = [{ id: p.id, name: p.name, updatedAt: saved.updatedAt }, ...list.filter((w) => w.id !== p.id)];
  await queueSet("index", { list: nextList });
  if (!exists) bumpStat("works");
  return nextList;
}

export async function loadWork(id: string): Promise<Project | null> {
  const rec = await pi.userState.get(workKey(id));
  const blob = rec?.blob as { project?: Project; z?: string } | undefined;
  if (blob?.z) return decodeShare(blob.z);
  return (blob?.project ?? null) as Project | null;
}

export async function deleteWork(id: string): Promise<WorkMeta[]> {
  const list = (await loadIndex()).filter((w) => w.id !== id);
  await queueSet("index", { list });
  await pi.userState.delete(workKey(id));
  return list;
}

/* ---------- profile ---------- */

async function sha(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function loadProfile(): Promise<Profile | null> {
  const rec = await pi.userState.get("profile");
  return (rec?.blob as unknown as Profile | undefined) ?? null;
}

export async function createProfile(email: string, password: string): Promise<Profile> {
  const salt = crypto.randomUUID();
  const profile = { email: email.trim(), salt, pwHash: await sha(`${salt}:${password}`) };
  await queueSet("profile", profile as unknown as Record<string, unknown>);
  return profile;
}

export async function verifyPassword(profile: Profile, password: string): Promise<boolean> {
  return (await sha(`${profile.salt}:${password}`)) === profile.pwHash;
}

/* ---------- prefs ---------- */

export type Prefs = { lang?: string; tourDone?: boolean };
export async function loadPrefs(): Promise<Prefs> {
  const rec = await pi.userState.get("prefs");
  return (rec?.blob as Prefs | undefined) ?? {};
}
export async function savePrefs(patch: Partial<Prefs>): Promise<void> {
  const current = await loadPrefs().catch((): Prefs => ({}));
  await queueSet("prefs", { ...current, ...patch });
}

/* ---------- stats ---------- */

const emptyStats = (): Stats => ({ works: 0, ai: 0, scans: 0, exports: 0, instruments: {}, rhythms: {}, days: {} });
let stats: Stats | null = null;
let statsLoad: Promise<Stats> | null = null;
let statsTimer: ReturnType<typeof setTimeout> | null = null;

export function loadStats(): Promise<Stats> {
  if (stats) return Promise.resolve(stats);
  statsLoad ??= pi.userState
    .get("stats")
    .then((rec) => {
      stats = { ...emptyStats(), ...((rec?.blob as unknown as Stats | undefined) ?? {}) };
      return stats;
    })
    .catch(() => {
      stats = emptyStats();
      return stats;
    });
  return statsLoad;
}

function top(map: Record<string, number>, limit = 30) {
  return Object.fromEntries(Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, limit));
}

export function bumpStat(kind: "works" | "ai" | "scans" | "exports", instrument?: string[], rhythm?: string[]) {
  void loadStats().then((s) => {
    s[kind] += 1;
    for (const i of instrument ?? []) s.instruments[i] = (s.instruments[i] ?? 0) + 1;
    for (const r of rhythm ?? []) s.rhythms[r] = (s.rhythms[r] ?? 0) + 1;
    const day = new Date().toISOString().slice(0, 10);
    s.days[day] = (s.days[day] ?? 0) + 1;
    s.instruments = top(s.instruments);
    s.rhythms = top(s.rhythms);
    s.days = top(s.days, 14);
    if (statsTimer) clearTimeout(statsTimer);
    statsTimer = setTimeout(() => {
      void queueSet("stats", s as unknown as Record<string, unknown>).catch(() => undefined);
    }, 6000);
  });
}

/* ---------- sharing ---------- */

const toB64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeShare(p: Project): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(p));
  const packed = typeof CompressionStream !== "undefined" ? await pipe(json, new CompressionStream("deflate-raw")) : json;
  return `${typeof CompressionStream !== "undefined" ? "z" : "r"}${toB64Url(packed)}`;
}

export async function decodeShare(token: string): Promise<Project | null> {
  try {
    const bytes = fromB64Url(token.slice(1));
    const raw = token[0] === "z" ? await pipe(bytes, new DecompressionStream("deflate-raw")) : bytes;
    const p = JSON.parse(new TextDecoder().decode(raw)) as Project;
    if (!p || typeof p.measures !== "number" || typeof p.timeNum !== "number") return null;
    p.measures = Math.min(Math.max(1, p.measures), 400);
    return p;
  } catch {
    return null;
  }
}
