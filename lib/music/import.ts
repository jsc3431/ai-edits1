import { INSTRUMENTS, INSTRUMENT_MAP, PACKS } from "./catalog";
import { applyScoreText, clone, formatBeat, getCell, parseMeasures, parseTokens, setTimeSignature } from "./notation";
import type { CellKey, Project, Span } from "./types";

export interface SplitResult {
  key?: string;
  timeSig?: string;
  bpm?: number;
  upper?: string;
  lower?: string;
  lyrics?: string;
}

export interface ScanBeat {
  n: string;
  c: number;
}
export interface ScanMeasure {
  beats: ScanBeat[];
  codes?: string[];
  lyrics?: (string | string[])[];
}
export interface ScanResult {
  key?: string;
  timeSig?: string;
  bpm?: number;
  upper?: ScanMeasure[];
  lower?: ScanMeasure[];
  insert?: ScanMeasure[];
  stages?: { kind: string; from: number; to: number }[];
  verses?: number;
  startBeat?: number;
  structure?: unknown;
  }

export type ScanLine = "upper" | "lower" | "insert";

export interface ScanProblem {
  line: ScanLine;
  measure: number;
  reasons: string[];
}

function lyricLines(v: string | string[] | undefined): string[] {
  if (v === undefined || v === null) return [];
  return (Array.isArray(v) ? v : [v]).map((s) => String(s ?? "").trim());
}

export function checkScan(r: ScanResult, fallbackBeats: number): ScanProblem[] {
  const m = /^(\d{1,2})\//.exec(r.timeSig ?? "");
  const N = m ? Number(m[1]) : fallbackBeats;
  const found = new Map<string, ScanProblem>();
  const add = (line: ScanLine, measure: number, reason: string) => {
    const k = `${line}-${measure}`;
    const cur = found.get(k) ?? { line, measure, reasons: [] };
    if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
    found.set(k, cur);
  };
  for (const line of ["upper", "lower", "insert"] as const) {
    let prevPitch: number | null = null;
    (r[line] ?? []).forEach((ms, mi) => {
      const beats = ms.beats ?? [];
      if (line !== "insert") {
        for (let bi = 0; bi < beats.length; bi++) {
          for (const tk of parseTokens(String(beats[bi]?.n ?? "").replace(/_/g, " "))) {
            if (tk.kind !== "note") continue;
            const pitch = [0, 0, 2, 4, 5, 7, 9, 11][tk.degree] + 12 * tk.oct;
            if (prevPitch !== null && Math.abs(pitch - prevPitch) > 12) add(line, mi, `第 ${bi + 1} 拍音高跳動過大，高低音點可能判斷錯誤`);
            prevPitch = pitch;
          }
        }
      }
      if (line !== "insert" && beats.length !== N) add(line, mi, `拍數為 ${beats.length}，應為 ${N}`);
      beats.forEach((b, bi) => {
        const text = String(b.n ?? "").trim();
        if (text && !parseTokens(text.replace(/_/g, " ")).length) add(line, mi, `第 ${bi + 1} 拍無法解讀（${text}）`);
        else if (text.split(/[\s_]+/).filter(Boolean).length > 4) add(line, mi, `第 ${bi + 1} 拍超過 4 個音`);
        if (typeof b.c === "number" && b.c < 0.75) add(line, mi, `第 ${bi + 1} 拍信心偏低`);
        const lyr = lyricLines(ms.lyrics?.[bi]).some(Boolean);
        const toks = parseTokens(text.replace(/_/g, " "));
        if (line !== "insert" && lyr && (toks.length === 0 || toks.every((t) => t.kind !== "note"))) add(line, mi, `第 ${bi + 1} 拍有歌詞但沒有音符（歌詞可能錯位）`);
      });
    });
  }
  return Array.from(found.values()).sort((a, b) => a.measure - b.measure || a.line.localeCompare(b.line));
}

export interface ComposeSection {
  id: string;
  lower?: string;
  upper?: string;
  lyrics?: string;
  upperInst?: string[];
  lowerInst?: string[];
}
export interface ComposeResult {
  title?: string;
  key?: string;
  timeSig?: string;
  bpm?: number;
  sections?: ComposeSection[];
}

const KEYS = ["C", "D", "E", "F", "G", "A", "B"];

function applyMeta(p: Project, r: { key?: string; timeSig?: string; bpm?: number }): Project {
  let next = clone(p);
  if (r.key && KEYS.includes(r.key)) next.key = r.key;
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(r.timeSig ?? "");
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12 && [2, 4, 8].includes(Number(m[2]))) {
    next = setTimeSignature(next, Number(m[1]), Number(m[2]));
  }
  if (r.bpm && r.bpm >= 40 && r.bpm <= 240) next.bpm = Math.round(r.bpm);
  return next;
}

export function applySplit(p: Project, r: SplitResult, start = 0): Project {
  let next = applyMeta(p, r);
  if (r.upper?.trim()) next = applyScoreText(next, r.upper, "upper", start);
  if (r.lower?.trim()) next = applyScoreText(next, r.lower, "lower", start);
  if (r.lyrics?.trim()) next = applyScoreText(next, r.lyrics, "lyrics", start);
  return next;
}

export type ScanTarget = "dual" | "upper" | "lower";

export function applyScan(p: Project, r: ScanResult, target: ScanTarget, start = 0): Project {
  let next = applyMeta(p, r);
  const N = next.timeNum;
  const up = r.upper ?? [];
  const lo = r.lower ?? [];
  const lines: { rows: ScanMeasure[]; track: "upper" | "lower" }[] =
    target === "dual"
      ? [
          { rows: up, track: "upper" },
          { rows: lo, track: "lower" },
        ]
      : [{ rows: target === "lower" ? (lo.length ? lo : up) : up.length ? up : lo, track: target }];
  const count = Math.max(0, ...lines.map((l) => l.rows.length));
  if (start + count > next.measures) next.measures = Math.min(400, start + count);
  for (const line of lines) {
    const ann: CellKey = line.track === "upper" ? "annUpper" : "annLower";
    line.rows.forEach((m, mi) => {
      const base = (start + mi) * N;
      if (!m) return;
      for (let b = 0; b < N; b++) {
        const beat = m?.beats?.[b];
        const value = beat ? formatBeat(parseTokens(String(beat.n ?? "").replace(/_/g, " "))) : "";
        put(next, line.track, base + b, value);
        const verses = lyricLines(m.lyrics?.[b]);
        if (verses.some(Boolean) && line.track !== "upper") {
          while (verses.length && !verses[verses.length - 1]) verses.pop();
          put(next, "lyrics", base + b, verses.join("\n"));
        }
      }
      if (m.codes?.length) {
        const cur = getCell(next, ann, base).split(/\s+/).filter(Boolean);
        put(next, ann, base, Array.from(new Set([...cur, ...m.codes])).join(" "));
      }
    });
  }
  const fills = r.insert ?? [];
  if (fills.length) {
    fills.forEach((m, mi) => {
      for (let b = 0; b < N; b++) {
        const beat = m?.beats?.[b];
        const value = beat ? formatBeat(parseTokens(String(beat.n ?? "").replace(/_/g, " "))) : "";
        put(next, "resonance", (start + mi) * N + b, value);
      }
    });
    if (start + fills.length > next.measures) next.measures = Math.min(400, start + fills.length);
  }
  applyStages(next, r.stages, start, count);
  if (start === 0 && count > 0) {
    if (next.sections[0] === undefined) next.sections[0] = "intro";
    const lead = Math.min(N, Math.floor(Number(r.startBeat) || 1)) - 1;
    if (lead > 0) {
      for (const key of ["upper", "lower", "lyrics", "resonance"] as CellKey[]) {
        for (let b = 0; b < lead; b++) delete next.cells[key]?.[b];
      }
    }
  }
  next.updatedAt = Date.now();
  return sanitizeProject(syncDanceRhythm(next));
}

function sanitizeProject(p: Project): Project {
  const n = clone(p);
  const total = Math.max(1, Math.min(400, Math.floor(Number(n.measures)) || 1));
  n.measures = total;
  const maxIdx = total * n.timeNum;
  const cells: Project["cells"] = {};
  for (const [key, map] of Object.entries(n.cells ?? {})) {
    if (!map || typeof map !== "object") continue;
    const clean: Record<number, string> = {};
    for (const [k, v] of Object.entries(map)) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0 || i >= maxIdx) continue;
      const s = typeof v === "string" ? v.trim() : "";
      if (s) clean[i] = s;
    }
    cells[key as CellKey] = clean;
  }
  n.cells = cells;
  n.sections = n.sections && typeof n.sections === "object" ? n.sections : {};
  n.transition = n.transition && typeof n.transition === "object" ? n.transition : {};
  const spanList = (list?: Span[]) =>
    (Array.isArray(list) ? list : []).filter(
      (s) => s && Number.isFinite(s.start) && Number.isFinite(s.end) && Array.isArray(s.ids) && s.start <= s.end,
    );
  n.spans = { upper: spanList(n.spans?.upper), lower: spanList(n.spans?.lower), rhythm: spanList(n.spans?.rhythm) };
  return n;
}

const STAGE_SECTION: Record<string, string> = { intro: "intro", main: "A", inter: "inter", outro: "outro" };

function stagePicks(pack: string): Record<string, string[]> {
  const filter = PACKS.find((x) => x.id === pack)?.filter;
  const pool = filter ? INSTRUMENTS.filter(filter) : INSTRUMENTS;
  const list = pool.length ? pool : INSTRUMENTS;
  const seen = new Set<string>();
  const distinct = list.filter((i) => {
    const k = i.voice ?? i.id;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const src = distinct.length >= 3 ? distinct : list;
  const at = (n: number) => src[Math.floor((src.length * n) / 3) % src.length].id;
  const main = at(0);
  const intro = at(1);
  const inter = at(2);
  return { intro: [intro], main: [main], inter: [inter], outro: [intro] };
}

function applyStages(p: Project, stages: ScanResult["stages"], start: number, count: number) {
  if (!stages?.length || count <= 0) return;
  const picks = stagePicks(p.pack);
  const last = start + count - 1;
  const clip = (s: Span) => s.end < start || s.start > last;
  p.spans.upper = p.spans.upper.filter(clip);
  p.spans.lower = p.spans.lower.filter(clip);
  for (const st of stages) {
    const from = start + Math.max(1, Math.floor(st.from)) - 1;
    const to = Math.min(last, start + Math.floor(st.to) - 1);
    const ids = picks[st.kind];
    if (!ids || !(from <= to) || from > last) continue;
    p.sections[from] = STAGE_SECTION[st.kind] ?? "A";
    p.spans.upper.push({ start: from, end: to, ids });
    p.spans.lower.push({ start: from, end: to, ids });
  }
}

export function syncDanceRhythm(p: Project): Project {
  if (!p.dance || p.spans.rhythm.length !== 1) return p;
  const s = p.spans.rhythm[0];
  if (!s.ids.some((id) => id.startsWith("舞步·"))) return p;
  return { ...p, spans: { ...p.spans, rhythm: [{ ...s, end: Math.max(s.end, p.measures - 1) }] } };
}

function put(p: Project, key: CellKey, idx: number, value: string) {
  const map = (p.cells[key] ??= {});
  if (value.trim()) map[idx] = value.trim();
  else delete map[idx];
}

const SECTION_IDS = ["intro", "A", "B", "C", "inter", "D", "outro"];

export function applyCompose(p: Project, r: ComposeResult): Project {
  let next = applyMeta(p, r);
  next.cells = {};
  next.sections = {};
  next.spans = { upper: [], lower: [], rhythm: next.spans.rhythm };
  next.measures = 1;
  if (r.title) next.name = r.title.slice(0, 40);
  const N = next.timeNum;
  let cursor = 0;
  for (const s of r.sections ?? []) {
    const lowerLen = s.lower ? parseMeasures(s.lower, N).length : 0;
    const upperLen = s.upper ? parseMeasures(s.upper, N).length : 0;
    const len = Math.max(lowerLen, upperLen, 1);
    if (cursor + len > 400) break;
    if (SECTION_IDS.includes(s.id)) next.sections[cursor] = s.id;
    if (s.lower?.trim()) next = applyScoreText(next, s.lower, "lower", cursor);
    if (s.upper?.trim()) next = applyScoreText(next, s.upper, "upper", cursor);
    if (s.lyrics?.trim()) next = applyScoreText(next, s.lyrics, "lyrics", cursor);
    const valid = (ids?: string[]) => (ids ?? []).filter((i) => INSTRUMENT_MAP.has(i)).slice(0, 3);
    const ui = valid(s.upperInst);
    const li = valid(s.lowerInst);
    if (ui.length) next.spans.upper.push({ start: cursor, end: cursor + len - 1, ids: ui });
    if (li.length) next.spans.lower.push({ start: cursor, end: cursor + len - 1, ids: li });
    cursor += len;
    next.measures = Math.max(next.measures, cursor);
  }
  next.measures = Math.max(1, cursor || next.measures);
  next.updatedAt = Date.now();
  return next;
}
