import { beatSlots, clone, formatBeat, getCell, parseTokens, setCell, totalBeats } from "./notation";
import type { CellKey, Project } from "./types";

/** 在 idx 插入一個空格並把後面全部往右推（dir=1），或刪除 idx 並把後面往左拉（dir=-1）。 */
export function shiftCells(p: Project, key: CellKey, idx: number, dir: 1 | -1): Project {
  const next = clone(p);
  const old = next.cells[key] ?? {};
  const total = totalBeats(p);
  const out: Record<number, string> = {};
  for (const [k, v] of Object.entries(old)) {
    const i = Number(k);
    if (i < idx) out[i] = v;
    else if (dir === 1) {
      if (i + 1 < total) out[i + 1] = v;
    } else if (i > idx) out[i - 1] = v;
  }
  next.cells[key] = out;
  next.updatedAt = Date.now();
  return next;
}

/** 清空一個小節（所有拍）。 */
export function clearMeasureCells(p: Project, key: CellKey, measure: number): Project {
  let next = p;
  for (let b = 0; b < p.timeNum; b++) next = setCell(next, key, measure * p.timeNum + b, "");
  return next;
}

const tokens = (cur: string) => (cur.trim() ? cur.trim().split(/\s+/) : []);

/** 加一槓：把一拍裡最後一個音拆成兩個（半拍），最多四個音。 */
export function addUnderline(p: Project, key: CellKey, idx: number): Project {
  const parts = tokens(getCell(p, key, idx));
  if (!parts.length || parts.length >= 4) return p;
  if (parts.length === 1) return setCell(p, key, idx, `${parts[0]} ${parts[0]}`);
  return setCell(p, key, idx, formatBeat(parseTokens([...parts, parts[parts.length - 1]].join(" "))));
}

/** 減一槓：把一拍內最後兩個音合併成一個。 */
export function removeUnderline(p: Project, key: CellKey, idx: number): Project {
  const parts = tokens(getCell(p, key, idx));
  if (parts.length < 2) return p;
  return setCell(p, key, idx, parts.slice(0, -1).join(" "));
}

const WEIGHT_BASE = 48;

/**
 * 只改一個音的底線：dir=1 加一槓（該音時值減半），dir=-1 減一槓（該音時值加倍）。
 * 其他音保持原本的時值，整拍依比例重新分配；不會新增或刪除音符。
 */
export function adjustNoteBars(p: Project, key: CellKey, idx: number, noteIdx: number, dir: 1 | -1): Project {
  const toks = parseTokens(getCell(p, key, idx));
  if (toks.length < 2 || noteIdx < 0 || noteIdx >= toks.length) return p;
  const ws = beatSlots(toks).map((s) => Math.max(1, Math.round(s * WEIGHT_BASE)));
  const before = ws[noteIdx];
  ws[noteIdx] = dir === 1 ? Math.max(1, Math.round(before / 2)) : Math.min(WEIGHT_BASE * 2, before * 2);
  if (ws[noteIdx] === before) return p;
  const allEqual = ws.every((w) => w === ws[0]);
  const keepDot = toks.some((t) => t.dot);
  const next = toks.map((t, i) => ({ ...t, w: allEqual && !keepDot ? undefined : ws[i] }));
  return setCell(p, key, idx, formatBeat(next));
}

/** 延音：此拍後面一格放入增時線。 */
export function extendNote(p: Project, key: CellKey, idx: number): Project {
  if (idx + 1 >= totalBeats(p)) return p;
  const nextCell = getCell(p, key, idx + 1);
  if (nextCell.trim() && nextCell.trim() !== "-") return p;
  const parts = tokens(nextCell);
  return setCell(p, key, idx + 1, [...parts, "-"].slice(0, 4).join(" "));
}

/** 減一拍：移除此拍後面最近一格的增時線。 */
export function shortenNote(p: Project, key: CellKey, idx: number): Project {
  for (let i = idx + 1; i < totalBeats(p); i++) {
    const c = getCell(p, key, i).trim();
    if (c === "-") continue;
    const prev = i - 1;
    return prev > idx ? setCell(p, key, prev, "") : p;
  }
  const last = totalBeats(p) - 1;
  return last > idx && getCell(p, key, last).trim() === "-" ? setCell(p, key, last, "") : p;
}

/** 讓歌詞格的三段（上、中、下）可獨立編輯。 */
export const LYRIC_LINES = 3;
export const splitLyric = (v: string): string[] => {
  const lines = v.split("\n");
  return Array.from({ length: LYRIC_LINES }, (_, i) => lines[i] ?? "");
};
export const joinLyric = (lines: string[]) => {
  const out = [...lines];
  while (out.length && !out[out.length - 1]) out.pop();
  return out.join("\n");
};
