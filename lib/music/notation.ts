import { INSTRUMENT_MAP, RHYTHM_MAP, SECTIONS } from "./catalog";
import type { CellKey, PlanKind, PlanPos, PlanRange, PlanSeg, Project } from "./types";

export const KEYS = ["C", "D", "E", "F", "G", "A", "B"];
const TONIC: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const clone = <T,>(x: T): T => structuredClone(x);

export function newProject(): Project {
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: "未命名作品",
    key: "C",
    semitone: 0,
    timeNum: 4,
    timeDen: 4,
    groove: "straight",
    bpm: 100,
    dance: "",
    pack: "mix",
    measures: 8,
    sections: { 0: "intro" },
    cells: {},
    transition: {},
    spans: { upper: [], lower: [], rhythm: [] },
    resonance: { enabled: false, instrument: "auto" },
    field: { mode: "stereo", pan: { upper: -0.35, lower: 0.25, res: 0, trans: 0.5, rhythm: 0, sfx: -0.6 } },
    updatedAt: Date.now(),
  };
}

/* ---------- tokens ---------- */

export interface Tok {
  kind: "note" | "rest" | "hold";
  degree: number;
  acc: string;
  oct: number;
  dot: boolean;
  /** 該音在一拍內的時值比例（例如 5*12 6*4 表示 3:1）；未標示時由附點規則或平分決定 */
  w?: number;
}

export function beatSlots(toks: Tok[]): number[] {
  const k = toks.length;
  if (k <= 1) return k ? [1] : [];
  let ws: number[];
  if (toks.some((t) => t.w)) {
    const min = Math.min(...toks.filter((t) => t.w).map((t) => t.w as number));
    ws = toks.map((t) => t.w ?? min);
  } else if (toks.some((t) => t.dot)) {
    ws = k === 2 ? toks.map((t) => (t.dot ? 3 : 1)) : toks.map((t) => (t.dot ? 1.5 : 1));
  } else {
    return toks.map(() => 1 / k);
  }
  const sum = ws.reduce((a, b) => a + b, 0);
  return ws.map((w) => w / sum);
}

export function parseTokens(cell: string | undefined): Tok[] {
  const out: Tok[] = [];
  if (!cell) return out;
  for (const raw of cell.trim().split(/[\s_]+/)) {
    if (!raw) continue;
    const hm = /^-(?:\*(\d{1,2}))?$/.exec(raw);
    if (hm) {
      const hw = hm[1] ? Number(hm[1]) : 0;
      out.push({ kind: "hold", degree: 0, acc: "", oct: 0, dot: false, ...(hw > 0 ? { w: hw } : {}) });
      continue;
    }
    const m = /^([#bn]?)([0-7])([',]*)(\.?)(?:\*(\d{1,2}))?$/.exec(raw);
    if (!m) continue;
    const oct = (m[3].match(/'/g)?.length ?? 0) - (m[3].match(/,/g)?.length ?? 0);
    const w = m[5] ? Number(m[5]) : 0;
    out.push({
      kind: m[2] === "0" ? "rest" : "note",
      degree: Number(m[2]),
      acc: m[1],
      oct,
      dot: m[4] === ".",
      ...(w > 0 ? { w } : {}),
    });
  }
  return out.slice(0, 4);
}

export function formatTok(t: Tok): string {
  if (t.kind === "hold") return t.w ? `-*${t.w}` : "-";
  const o = t.oct > 0 ? "'".repeat(t.oct) : ",".repeat(-t.oct);
  return `${t.acc}${t.degree}${o}${t.dot ? "." : ""}${t.w ? `*${t.w}` : ""}`;
}

export const formatBeat = (toks: Tok[]) => toks.map(formatTok).join(" ");

export function tokMidi(t: Tok, p: Pick<Project, "key" | "semitone">, acc: string): number {
  const a = acc === "#" ? 1 : acc === "b" ? -1 : 0;
  return (TONIC[p.key] ?? 60) + p.semitone + MAJOR[t.degree - 1] + a + 12 * t.oct;
}

/* ---------- cells ---------- */

export const getCell = (p: Project, key: CellKey, idx: number) => p.cells[key]?.[idx] ?? "";

export function setCell(p: Project, key: CellKey, idx: number, value: string): Project {
  const next = clone(p);
  const map = (next.cells[key] ??= {});
  if (value.trim()) map[idx] = value.trim();
  else delete map[idx];
  next.updatedAt = Date.now();
  return next;
}

export const totalBeats = (p: Project) => p.measures * p.timeNum;
export const beatSeconds = (p: Pick<Project, "bpm" | "timeDen">) => (60 / p.bpm) * (4 / p.timeDen);

/* ---------- text parsing ---------- */

export interface ParsedMeasure {
  beats: string[];
  codes: string[];
}

export function parseMeasures(text: string, n: number, raw = false): ParsedMeasure[] {
  const parts = text.replace(/\s*\n+\s*/g, " ").split(/(\|\|:|\|:|:\|\||:\||\|\||\|)/);
  const out: ParsedMeasure[] = [];
  let pendingRs = false;
  parts.forEach((part, idx) => {
    if (idx % 2 === 1) {
      if (part.includes(":|") && out.length) out[out.length - 1].codes.push("re");
      if (part.endsWith("|:")) pendingRs = true;
      return;
    }
    let body = part.trim();
    if (!body) return;
    const codes: string[] = [];
    body = body.replace(/<([a-z0-9:]+)>/gi, (_, c: string) => {
      codes.push(c.toLowerCase() === "ch" ? "ch:C" : c);
      return " ";
    });
    body = body.trim();
    if (pendingRs) {
      codes.push("rs");
      pendingRs = false;
    }
    let beats = body ? body.split(/\s+/) : [];
    beats = beats.map((b) => {
      if (raw) return b === "_" || b === "·" ? "" : b;
      return formatBeat(parseTokens(b.replace(/_/g, " ")));
    });
    while (beats.length < n) beats.push("");
    beats = beats.slice(0, n);
    out.push({ beats, codes });
  });
  return out;
}

/** 把智慧鏡頭、文書軟體常見的全形與替代符號，換成本 app 的文字簡譜格式 */
export function normalizeJianpuText(s: string): string {
  return s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[｜│┃∣¦丨]/g, "|")
    .replace(/[—–―ー−－─]/g, " - ")
    .replace(/[’‘＇′´`]/g, "'")
    .replace(/．/g, ".")
    .replace(/♯/g, "#")
    .replace(/♭/g, "b")
    .replace(/[•·・●○]/g, "")
    .replace(/=/g, "_")
    .replace(/[\u3000\u00a0\t]/g, " ");
}

/** 找出載入後會被略過的符號，讓使用者能先修正 */
export function scoreTextIssues(text: string): string[] {
  const body = text.replace(/<[a-z0-9:]+>/gi, " ").replace(/(\|\|:|\|:|:\|\||:\||\|\||\|)/g, " ");
  const bad = new Set<string>();
  for (const raw of body.split(/[\s_]+/)) {
    if (!raw) continue;
    if (/^-(?:\*(\d{1,2}))?$/.test(raw)) continue;
    if (/^([#bn]?)([0-7])([',]*)(\.?)(?:\*(\d{1,2}))?$/.test(raw)) continue;
    bad.add(raw);
  }
  return Array.from(bad).slice(0, 8);
}

export function ensureMeasures(p: Project, count: number): Project {
  if (count <= p.measures) return p;
  return { ...p, measures: count };
}

export function applyScoreText(
  p: Project,
  text: string,
  target: "upper" | "lower" | "lyrics",
  startMeasure = 0,
): Project {
  const n = p.timeNum;
  const parsed = parseMeasures(text, n, target === "lyrics");
  let next = ensureMeasures(clone(p), startMeasure + parsed.length);
  const annKey: CellKey = target === "upper" ? "annUpper" : "annLower";
  parsed.forEach((m, mi) => {
    const base = (startMeasure + mi) * n;
    m.beats.forEach((b, bi) => {
      next = setCellMut(next, target, base + bi, b);
    });
    if (target !== "lyrics" && m.codes.length) {
      const cur = getCell(next, annKey, base);
      const merged = Array.from(new Set([...cur.split(/\s+/).filter(Boolean), ...m.codes]));
      next = setCellMut(next, annKey, base, merged.join(" "));
    }
  });
  next.updatedAt = Date.now();
  return next;
}

function setCellMut(p: Project, key: CellKey, idx: number, value: string): Project {
  const map = (p.cells[key] ??= {});
  if (value.trim()) map[idx] = value.trim();
  else delete map[idx];
  return p;
}

/* ---------- structural measure operations ---------- */

function remapMeasures(p: Project, map: (m: number) => number | null): Project {
  const n = p.timeNum;
  const next = clone(p);
  const remapCells = (cells: Record<number, string> | undefined) => {
    const out: Record<number, string> = {};
    for (const [k, v] of Object.entries(cells ?? {})) {
      const idx = Number(k);
      const m = Math.floor(idx / n);
      const nm = map(m);
      if (nm !== null) out[nm * n + (idx % n)] = v;
    }
    return out;
  };
  (Object.keys(next.cells) as CellKey[]).forEach((key) => {
    next.cells[key] = remapCells(next.cells[key]);
  });
  const sec: Record<number, string> = {};
  for (const [k, v] of Object.entries(next.sections)) {
    const nm = map(Number(k));
    if (nm !== null) sec[nm] = v;
  }
  next.sections = sec;
  const tr: Record<number, string> = {};
  for (const [k, v] of Object.entries(next.transition)) {
    const nm = map(Number(k));
    if (nm !== null) tr[nm] = v;
  }
  next.transition = tr;
  return next;
}

export function insertMeasure(p: Project, at: number): Project {
  const next = remapMeasures(p, (m) => (m >= at ? m + 1 : m));
  next.measures = p.measures + 1;
  return next;
}

export function deleteMeasure(p: Project, at: number): Project {
  if (p.measures <= 1) return p;
  const next = remapMeasures(p, (m) => (m === at ? null : m > at ? m - 1 : m));
  next.measures = p.measures - 1;
  const fix = (spans: Project["spans"]["upper"]) =>
    spans
      .map((s) => ({
        ...s,
        start: s.start > at ? s.start - 1 : s.start,
        end: s.end >= at ? Math.max(s.end - 1, 0) : s.end,
      }))
      .filter((s) => s.end >= s.start && s.start < next.measures);
  next.spans = { upper: fix(next.spans.upper), lower: fix(next.spans.lower), rhythm: fix(next.spans.rhythm) };
  return next;
}

export function duplicateMeasure(p: Project, at: number): Project {
  const n = p.timeNum;
  const next = insertMeasure(p, at + 1);
  (Object.keys(next.cells) as CellKey[]).forEach((key) => {
    const cells = next.cells[key] ?? {};
    for (let b = 0; b < n; b++) {
      const v = cells[at * n + b];
      if (v) cells[(at + 1) * n + b] = v;
    }
    next.cells[key] = cells;
  });
  return next;
}

export function moveMeasure(p: Project, at: number, dir: -1 | 1): Project {
  const to = at + dir;
  if (to < 0 || to >= p.measures) return p;
  return remapMeasures(p, (m) => (m === at ? to : m === to ? at : m));
}

export function setTimeSignature(p: Project, num: number, den: number): Project {
  const beats = totalBeats(p);
  const next = clone(p);
  next.timeNum = num;
  next.timeDen = den;
  next.measures = Math.max(1, Math.ceil(beats / num));
  next.updatedAt = Date.now();
  return next;
}

/* ---------- reading aids ---------- */

const STRUCT = new Set(["rs", "re", "dc", "ds", "segno", "tocoda", "coda", "fine", "dim", "rit"]);

function voltaRange(code: string): [number, number] | null {
  const m = /^v([1-6])(?:_([1-6]))?$/.exec(code);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return a <= b ? [a, b] : [b, a];
}

function repeatCountOf(code: string): number | null {
  const m = /^x([2-9])$/.exec(code);
  return m ? Number(m[1]) : null;
}

function isStructCode(c: string): boolean {
  return STRUCT.has(c) || voltaRange(c) !== null || repeatCountOf(c) !== null;
}

export function measureCodes(p: Project, m: number): Set<string> {
  const out = new Set<string>();
  for (let b = 0; b < p.timeNum; b++) {
    for (const key of ["annUpper", "annLower"] as CellKey[]) {
      for (const c of getCell(p, key, m * p.timeNum + b).split(/\s+/)) if (isStructCode(c)) out.add(c);
    }
  }
  return out;
}

export type VoltaSpan = { lo: number; hi: number } | null;

/** 每個小節屬於第幾房（1~6 房，可合併如 1~3 房）；不在任何房內為 null。 */
export function voltaMap(p: Project): VoltaSpan[] {
  const out: VoltaSpan[] = [];
  let cur: VoltaSpan = null;
  let prevRe = false;
  for (let m = 0; m < p.measures; m++) {
    const codes = measureCodes(p, m);
    let own: VoltaSpan = null;
    for (const c of codes) {
      const r = voltaRange(c);
      if (r) own = { lo: r[0], hi: r[1] };
    }
    if (own) cur = own;
    else if (prevRe || codes.has("rs") || (m > 0 && p.sections[m])) cur = null;
    out.push(cur);
    prevRe = codes.has("re");
  }
  return out;
}

export function verseCount(p: Project, fromMeasure = 0, toMeasure = p.measures - 1): number {
  let max = 1;
  for (let m = fromMeasure; m <= toMeasure; m++) {
    for (let b = 0; b < p.timeNum; b++) {
      const lines = getCell(p, "lyrics", m * p.timeNum + b)
        .split("\n")
        .filter((s) => s.trim()).length;
      if (lines > max) max = lines;
    }
  }
  return Math.min(max, 6);
}

function repeatTimes(p: Project, codes: Set<string>[], vm: VoltaSpan[], rs: number, re: number): number {
  let explicit = 0;
  for (let k = rs; k <= re; k++) {
    for (const c of codes[k]) {
      const x = repeatCountOf(c);
      if (x) explicit = x;
    }
  }
  if (explicit) return explicit;
  let hi = 0;
  let seen = false;
  for (let k = rs; k < codes.length; k++) {
    if (k > rs && codes[k].has("rs")) break;
    const v = vm[k];
    if (v) {
      seen = true;
      hi = Math.max(hi, v.hi);
    } else if (seen) break;
  }
  if (hi > 0) return Math.max(2, hi);
  return Math.max(2, verseCount(p, rs, re));
}

/* ---------- 段落編排（節／拍／音 範圍） ---------- */

export interface PlanPiece {
  m: number;
  w0: number;
  w1: number;
}

export const PLAN_KIND_NAME: Record<PlanKind, string> = { intro: "前奏", main: "主樂", inter: "間奏", outro: "結尾" };

function beatTokens(p: Project, m: number, b: number): Tok[] {
  const idx = m * p.timeNum + b;
  const up = parseTokens(getCell(p, "upper", idx));
  const lo = parseTokens(getCell(p, "lower", idx));
  return lo.length >= up.length ? lo : up;
}

export function beatNoteCount(p: Project, m: number, b: number): number {
  return Math.max(1, beatTokens(p, m, b).length);
}

export function endPosOfMeasure(p: Project, m: number): PlanPos {
  const mm = Math.min(Math.max(0, m), p.measures - 1);
  const b = p.timeNum - 1;
  return { m: mm, b, n: beatNoteCount(p, mm, b) - 1 };
}

function clampPos(p: Project, pos: PlanPos): PlanPos {
  return {
    m: Math.min(Math.max(0, pos.m), p.measures - 1),
    b: Math.min(Math.max(0, pos.b), p.timeNum - 1),
    n: Math.max(0, pos.n),
  };
}

function beatPoint(p: Project, pos: PlanPos, end: boolean): number {
  const toks = beatTokens(p, pos.m, pos.b);
  if (!toks.length) return pos.b + (end ? 1 : 0);
  const slots = beatSlots(toks);
  const k = Math.min(pos.n, toks.length - 1);
  let acc = 0;
  for (let i = 0; i < k; i++) acc += slots[i] ?? 0;
  return pos.b + acc + (end ? (slots[k] ?? 0) : 0);
}

export function planRangeValid(p: Project, r: PlanRange): boolean {
  const a = clampPos(p, r.from);
  const z = clampPos(p, r.to);
  return z.m * p.timeNum + beatPoint(p, z, true) > a.m * p.timeNum + beatPoint(p, a, false) + 1e-6;
}

export function planPieces(p: Project): PlanPiece[] | null {
  if (!p.plan?.length) return null;
  const N = p.timeNum;
  const out: PlanPiece[] = [];
  const addRange = (r: PlanRange) => {
    const a = clampPos(p, r.from);
    const z = clampPos(p, r.to);
    const S = a.m * N + beatPoint(p, a, false);
    const E = z.m * N + beatPoint(p, z, true);
    if (E <= S + 1e-6) return;
    for (let m = a.m; m <= z.m; m++) {
      const w0 = m === a.m ? S - m * N : 0;
      const w1 = m === z.m ? E - m * N : N;
      if (w1 - w0 > 1e-6) out.push({ m, w0, w1 });
    }
  };
  for (const seg of p.plan) {
    addRange(seg);
    for (const j of seg.jumps ?? []) addRange(j);
  }
  return out.length ? out : null;
}

export function planLabels(plan: PlanSeg[]): string[] {
  const total: Record<PlanKind, number> = { intro: 0, main: 0, inter: 0, outro: 0 };
  const seen: Record<PlanKind, number> = { intro: 0, main: 0, inter: 0, outro: 0 };
  plan.forEach((s) => total[s.kind]++);
  return plan.map((s) => {
    const k = ++seen[s.kind];
    const numbered = s.kind === "main" || s.kind === "inter" || total[s.kind] > 1;
    return PLAN_KIND_NAME[s.kind] + (numbered ? String(k) : "");
  });
}

export function autoPlan(p: Project): PlanSeg[] {
  const starts = Object.keys(p.sections)
    .map(Number)
    .filter((m) => m >= 0 && m < p.measures)
    .sort((a, b) => a - b);
  if (!starts.length || starts[0] !== 0) starts.unshift(0);
  return starts.map((s, i) => {
    const next = starts[i + 1] ?? p.measures;
    const id = p.sections[s] ?? "";
    const kind: PlanKind = id === "intro" ? "intro" : id === "inter" ? "inter" : id === "outro" ? "outro" : "main";
    return {
      id: `seg${i}${Math.random().toString(36).slice(2, 6)}`,
      kind,
      from: { m: s, b: 0, n: 0 },
      to: endPosOfMeasure(p, next - 1),
      jumps: [],
    };
  });
}

function applyWindows(p: Project, base: Schedule, win: PlanPiece[]): Schedule {
  const newStarts: number[] = [];
  let acc = 0;
  win.forEach((w, r) => {
    newStarts.push(acc);
    acc += (w.w1 - w.w0) * base.scales[r];
  });
  const locate = (t: number) => {
    let r = 0;
    for (let i = 0; i < base.starts.length; i++) if (base.starts[i] <= t + 1e-6) r = i;
    return r;
  };
  const eps = 1e-6;
  const notes: NoteEv[] = [];
  for (const e of base.notes) {
    const r = locate(e.t);
    const sc = base.scales[r];
    const w = win[r];
    const local = (e.t - base.starts[r]) / sc;
    if (e.part === "trans") {
      notes.push({ ...e, t: newStarts[r], dur: (w.w1 - w.w0) * sc * 0.95 });
      continue;
    }
    if (local < w.w0 - eps || local >= w.w1 - eps) continue;
    notes.push({ ...e, t: newStarts[r] + (local - w.w0) * sc, dur: Math.max(0.08, Math.min(e.dur, (w.w1 - local) * sc)) });
  }
  const hits: HitEv[] = [];
  for (const h of base.hits) {
    const r = locate(h.t);
    const w = win[r];
    const local = (h.t - base.starts[r]) / base.scales[r];
    if (local < w.w0 - eps || local >= w.w1 - eps) continue;
    hits.push({ ...h, t: newStarts[r] + (local - w.w0) * base.scales[r] });
  }
  const sfx: { t: number; id: string }[] = [];
  for (const s of base.sfx) {
    const r = locate(s.t);
    const w = win[r];
    const local = (s.t - base.starts[r]) / base.scales[r];
    if (local < w.w0 - eps || local >= w.w1 - eps) continue;
    sfx.push({ ...s, t: newStarts[r] + (local - w.w0) * base.scales[r] });
  }
  return { notes, hits, sfx, starts: newStarts, scales: base.scales, total: acc, offs: win.map((w) => w.w0) };
}

export function computeRoute(p: Project): number[] {
  const pieces = planPieces(p);
  if (pieces) return pieces.map((x) => x.m);
  const n = p.measures;
  const codes = Array.from({ length: n }, (_, m) => measureCodes(p, m));
  const vm = voltaMap(p);
  const segno = codes.findIndex((c) => c.has("segno"));
  const codaIdx = codes.findIndex((c) => c.has("coda"));
  const out: number[] = [];
  let i = 0;
  let rs = 0;
  let pass = 0;
  let jumped = false;
  let landing = false;
  const done = new Set<string>();
  let guard = 0;
  while (i < n && guard++ < 4000) {
    const c = codes[i];
    if (c.has("rs") && !jumped && !landing) {
      rs = i;
      pass = 0;
    }
    landing = false;
    const volta = vm[i];
    if (volta) {
      const play = jumped ? volta.hi >= 2 : pass + 1 >= volta.lo && pass + 1 <= volta.hi;
      if (!play) {
        i++;
        continue;
      }
    }
    out.push(i);
    if (jumped && c.has("fine")) break;
    if (jumped && c.has("tocoda") && codaIdx >= 0 && codaIdx !== i && !done.has("coda")) {
      done.add("coda");
      i = codaIdx;
      continue;
    }
    if (!jumped && c.has("re")) {
      const times = repeatTimes(p, codes, vm, rs, i);
      if (pass < times - 1) {
        pass++;
        i = rs;
        landing = true;
        continue;
      }
      pass = 0;
    }
    if (c.has("dc") && !done.has("dc")) {
      done.add("dc");
      jumped = true;
      i = 0;
      pass = 0;
      continue;
    }
    if (c.has("ds") && !done.has("ds")) {
      done.add("ds");
      jumped = true;
      i = segno >= 0 ? segno : 0;
      pass = 0;
      continue;
    }
    i++;
  }
  return out;
}

export function sectionOf(p: Project, m: number): string {
  for (let i = m; i >= 0; i--) if (p.sections[i]) return p.sections[i];
  return "";
}

export function sectionName(id: string): string {
  return SECTIONS.find((s) => s.id === id)?.name ?? id;
}

export function routeSummary(p: Project, route: number[]): string[] {
  const vm = voltaMap(p);
  const segs: string[] = [];
  let lastLabel = "";
  route.forEach((m, idx) => {
    const jump = idx > 0 && m !== route[idx - 1] + 1;
    const base = sectionName(sectionOf(p, m)) || `第${m + 1}小節`;
    const v = vm[m];
    const label = v ? `${base}（${v.lo === v.hi ? v.lo : `${v.lo}~${v.hi}`}房）` : base;
    if (jump || label !== lastLabel) {
      segs.push(label);
      lastLabel = label;
    }
  });
  const total = new Map<string, number>();
  segs.forEach((s) => total.set(s, (total.get(s) ?? 0) + 1));
  const seen = new Map<string, number>();
  return segs.map((s) => {
    if ((total.get(s) ?? 0) < 2) return s;
    const k = (seen.get(s) ?? 0) + 1;
    seen.set(s, k);
    return `${s}第${k}遍`;
  });
}

function codeLabel(c: string): string | null {
  if (CODE_LABEL[c]) return CODE_LABEL[c];
  const v = voltaRange(c);
  if (v) return v[0] === v[1] ? `第 ${v[0]} 房 ${v[0]}.` : `第 ${v[0]}~${v[1]} 房`;
  const x = repeatCountOf(c);
  if (x) return `反覆 ${x} 次`;
  return null;
}

const CODE_LABEL: Record<string, string> = {
  rs: "反覆開始 ||:",
  re: "反覆結束 :||",
  dc: "D.C.",
  ds: "D.S.",
  segno: "𝄋 段落記號",
  tocoda: "To Coda ⊕",
  coda: "Coda ⊕",
  fine: "Fine",
};

export function marksList(p: Project): { measure: number; code: string; label: string }[] {
  const out: { measure: number; code: string; label: string }[] = [];
  for (let m = 0; m < p.measures; m++) {
    for (const c of measureCodes(p, m)) {
      const label = codeLabel(c);
      if (label) out.push({ measure: m, code: c, label });
    }
  }
  return out;
}

/* ---------- schedule ---------- */

export interface NoteEv {
  t: number;
  dur: number;
  midi: number;
  inst: string;
  vel: number;
  part: string;
}
export interface HitEv {
  t: number;
  perc: string;
  vel: number;
}
export interface Schedule {
  notes: NoteEv[];
  hits: HitEv[];
  sfx: { t: number; id: string }[];
  starts: number[];
  scales: number[];
  total: number;
  offs?: number[];
}

const DEFAULT_INST = "鋼琴";

function spanIds(spans: Project["spans"]["upper"], m: number): string[] {
  const hit = spans.filter((s) => m >= s.start && m <= s.end);
  return hit.flatMap((s) => s.ids);
}

export function autoResonance(instId: string): string {
  const inst = INSTRUMENT_MAP.get(instId);
  if (!inst) return "大提琴";
  if (inst.voice === "bow") return inst.shift && inst.shift < -10 ? "低音提琴" : "大提琴";
  if (inst.voice === "pluck") return "大阮";
  if (inst.voice === "key") return "大提琴";
  return inst.high ? "大提琴" : "法國號";
}

const CHORD_ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function buildSchedule(p: Project, route: number[], opts: { metronome?: boolean } = {}): Schedule {
  const base = buildBaseSchedule(p, route, opts);
  const pieces = planPieces(p);
  if (pieces && pieces.length === route.length && pieces.every((x, i) => x.m === route[i])) {
    return applyWindows(p, base, pieces);
  }
  return base;
}

function buildBaseSchedule(p: Project, route: number[], opts: { metronome?: boolean } = {}): Schedule {
  const N = p.timeNum;
  const scales = route.map((m) => (measureCodes(p, m).has("rit") ? 1.25 : 1));
  const starts: number[] = [];
  let acc = 0;
  route.forEach((_, r) => {
    starts.push(acc);
    acc += N * scales[r];
  });

  const notes: NoteEv[] = [];
  const hits: HitEv[] = [];
  const sfx: { t: number; id: string }[] = [];
  const swing = p.groove === "swing";

  const lines: { key: "upper" | "lower"; ann: CellKey; spans: Project["spans"]["upper"] }[] = [
    { key: "upper", ann: "annUpper", spans: p.spans.upper },
    { key: "lower", ann: "annLower", spans: p.spans.lower },
  ];

  const trackEvents: Record<string, NoteEv[]> = { upper: [], lower: [] };

  for (const line of lines) {
    let last: { ev: NoteEv[]; raw: number; art: number } | null = null;
    let lastMidi = -1;
    let tieNext = false;
    let prevM = -2;
    route.forEach((m, r) => {
      if (m !== prevM + 1) last = null;
      prevM = m;
      const sc = scales[r];
      const accMap = new Map<string, string>();
      const ids = spanIds(line.spans, m);
      const insts = ids.length ? ids : [DEFAULT_INST];
      const dim = measureCodes(p, m).has("dim");
      for (let b = 0; b < N; b++) {
        const idx = m * N + b;
        const annTokens = getCell(p, line.ann, idx).split(/\s+/).filter(Boolean);
        const art = annTokens.includes("stac")
          ? 0.4
          : annTokens.includes("hold")
            ? 1
            : annTokens.includes("slur")
              ? 1.05
              : annTokens.includes("breath")
                ? 0.7
                : 0.9;
        const ferm = annTokens.includes("ferm") ? 1.8 : 1;
        if (annTokens.includes("tie")) tieNext = true;
        for (const tk of annTokens) {
          if (tk.startsWith("ch:")) {
            const name = tk.slice(3);
            const root = CHORD_ROOT[name[0]?.toUpperCase()] ?? 0;
            const minor = name.includes("m") && !name.includes("maj");
            const base = (TONIC_BASE(p) - 12 + root);
            [0, minor ? 3 : 4, 7].forEach((iv) =>
              notes.push({ t: starts[r] + b * sc, dur: sc * 0.95, midi: base + iv, inst: insts[0], vel: 0.35, part: "res" }),
            );
          }
        }
        const toks = parseTokens(getCell(p, line.key, idx));
        const k = toks.length || 1;
        const slots = beatSlots(toks);
        const plain = !toks.some((t) => t.w || t.dot);
        let cursor = 0;
        toks.forEach((tk, i) => {
          let slot = slots[i] ?? 1;
          let offset = cursor;
          cursor += slot;
          if (swing && k === 2 && plain) {
            offset = i === 0 ? 0 : 0.62;
            slot = i === 0 ? 0.62 : 0.38;
          }
          const dotMul = k === 1 && tk.dot ? 1.5 : 1;
          const t0 = starts[r] + (b + offset) * sc;
          if (tk.kind === "hold") {
            if (last) last.raw += slot * sc;
            return;
          }
          if (tk.kind === "rest") {
            last = null;
            lastMidi = -1;
            tieNext = false;
            return;
          }
          const key2 = `${tk.degree}:${tk.oct}`;
          if (tk.acc === "n") accMap.delete(key2);
          else if (tk.acc) accMap.set(key2, tk.acc);
          const midi = tokMidi(tk, p, tk.acc === "n" ? "" : tk.acc || accMap.get(key2) || "");
          if (tieNext && last && midi === lastMidi) {
            last.raw += slot * sc * dotMul;
            tieNext = false;
            return;
          }
          tieNext = false;
          const raw = slot * sc * dotMul * ferm;
          const evs: NoteEv[] = insts.map((inst) => ({
            t: t0,
            dur: raw,
            midi,
            inst,
            vel: (dim ? 0.55 : 0.85) * (b === 0 && i === 0 ? 1 : 0.9),
            part: line.key,
          }));
          evs.forEach((e) => trackEvents[line.key].push(e));
          last = { ev: evs, raw, art };
          lastMidi = midi;
        });
        if (last) {
          const l = last as { ev: NoteEv[]; raw: number; art: number };
          l.ev.forEach((e) => (e.dur = Math.max(0.08, l.raw * l.art)));
        }
      }
      // finalize durations at end of measure for any pending hold chain
      if (last) {
        const l = last as { ev: NoteEv[]; raw: number; art: number };
        l.ev.forEach((e) => (e.dur = Math.max(0.08, l.raw * l.art)));
      }
    });
  }
  notes.push(...trackEvents.upper, ...trackEvents.lower);

  const resInst =
    p.resonance.instrument === "auto"
      ? autoResonance((trackEvents.upper[0] ?? trackEvents.lower[0])?.inst ?? DEFAULT_INST)
      : p.resonance.instrument;
  route.forEach((m, r) => {
    const sc = scales[r];
    for (let b = 0; b < N; b++) {
      const toks = parseTokens(getCell(p, "resonance", m * N + b));
      const k = toks.length || 1;
      const slots = beatSlots(toks);
      let cursor = 0;
      toks.forEach((tk, i) => {
        const slot = slots[i] ?? 1;
        const offset = cursor;
        cursor += slot;
        if (tk.kind !== "note") return;
        notes.push({
          t: starts[r] + (b + offset) * sc,
          dur: slot * sc * 0.95 * (k === 1 && tk.dot ? 1.5 : 1),
          midi: tokMidi(tk, p, tk.acc === "n" ? "" : tk.acc),
          inst: resInst,
          vel: 0.6,
          part: "res",
        });
      });
    }
  });

  if (p.resonance.enabled) {
    const src = trackEvents.upper.length ? trackEvents.upper : trackEvents.lower;
    const first = src[0]?.inst ?? DEFAULT_INST;
    const chosen = (p.resonance.instruments ?? []).filter((id) => INSTRUMENT_MAP.has(id)).slice(0, 3);
    const insts2 = chosen.length
      ? chosen
      : [p.resonance.instrument === "auto" ? autoResonance(first) : p.resonance.instrument];
    const vary = p.resonance.mode === "vary";
    const seen = new Set<string>();
    const uniq = src.filter((e) => {
      const key = `${e.t.toFixed(3)}:${e.midi}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const measureOf = (t: number) => {
      let r = 0;
      for (let i = 0; i < starts.length; i++) if (starts[i] <= t + 1e-6) r = i;
      return r;
    };
    const groups = new Map<number, NoteEv[]>();
    for (const e of uniq) {
      const r = measureOf(e.t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r)!.push(e);
    }
    const shifts = [4, -3, 7, 2, -5, 5];
    let cursor = 0;
    for (const list of groups.values()) {
      list.forEach((e, i) => {
        let midi = e.midi - 12;
        if (vary && list.length > 2 && i > 0 && i < list.length - 1) midi += shifts[cursor++ % shifts.length];
        insts2.forEach((inst, k) =>
          notes.push({ t: e.t, dur: e.dur * 1.1, midi: midi - (k === 2 ? 12 : 0), inst, vel: e.vel * (0.55 / Math.sqrt(insts2.length)), part: "res" }),
        );
      });
    }
  }

  route.forEach((m, r) => {
    const tr = p.transition[m];
    if (tr) {
      const root = TONIC_BASE(p) - 12;
      [0, 7].forEach((iv) =>
        notes.push({ t: starts[r], dur: N * scales[r] * 0.95, midi: root + iv, inst: tr, vel: 0.4, part: "trans" }),
      );
    }
    for (let b = 0; b < N; b++) {
      const id = getCell(p, "insert", m * N + b);
      if (id) sfx.push({ t: starts[r] + b * scales[r], id });
    }
    const rhythmIds = spanIds(p.spans.rhythm, m);
    for (const rid of rhythmIds) {
      const rh = RHYTHM_MAP.get(rid);
      if (!rh) continue;
      for (const layer of rh.layers) {
        for (let b = 0; b < N; b++) {
          const pat = layer.beats[b % layer.beats.length];
          for (let s = 0; s < pat.length; s++) {
            const ch = pat[s];
            if (ch === ".") continue;
            const vel = Number(ch) / 3;
            if (!vel) continue;
            const sub = pat.length === 8 ? s / 8 : s / 4;
            if (p.groove === "half") {
              if ((layer.perc === "snare" || layer.perc === "clap") && b !== Math.floor(N / 2)) continue;
              if (layer.perc === "kick" && b !== 0) continue;
            }
            let at = b + sub;
            if (swing && sub % 0.5 !== 0) at += 0.12;
            hits.push({ t: starts[r] + at * scales[r], perc: layer.perc, vel });
          }
          if (p.groove === "sync") hits.push({ t: starts[r] + (b + 0.75) * scales[r], perc: "hat", vel: 0.6 });
          if (p.groove === "dembow" && layer === rh.layers[0]) {
            hits.push({ t: starts[r] + (b + (b % 2 === 0 ? 0.75 : 0.5)) * scales[r], perc: "snare", vel: 0.7 });
            if (b % 2 === 0) hits.push({ t: starts[r] + b * scales[r], perc: "kick", vel: 0.9 });
          }
        }
      }
    }
    if (opts.metronome) {
      for (let b = 0; b < N; b++) hits.push({ t: starts[r] + b * scales[r], perc: "click", vel: b === 0 ? 1 : 0.6 });
    }
  });

  return { notes, hits, sfx, starts, scales, total: acc };
}

function TONIC_BASE(p: Project): number {
  return (TONIC[p.key] ?? 60) + p.semitone;
}

export function routePosToGrid(p: Project, route: number[], sched: Schedule, pos: number): number {
  const N = p.timeNum;
  let r = 0;
  for (let i = 0; i < sched.starts.length; i++) {
    if (sched.starts[i] <= pos) r = i;
  }
  const local = (pos - sched.starts[r]) / sched.scales[r] + (sched.offs?.[r] ?? 0);
  return route[r] * N + Math.min(local, N);
}
