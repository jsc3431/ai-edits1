import { normalizeJianpuText } from "./notation";

const NOTE_TOKEN = /^([#bn]?)([0-7])([',]*)(\.?)(?:\*(\d{1,2}))?$/;
const DASH_TOKEN = /^-(?:\*(\d{1,2}))?$/;
const SEPARATOR = /(\|\|:|\|:|:\|\||:\||\|\||\|)/;
const BEAT_OR_BAR = /\|\|:|\|:|:\|\||:\||\|\||\||[^\s|:]+/g;
const CHORD_TOKEN =
  /^(?:N\.?C\.?|[A-G](?:#|b|♯|♭)?(?:maj|min|dim|aug|sus|add|m|M|\+|°|ø)?\d{0,2}(?:(?:sus|add|b|#)\d{1,2})*(?:\/[A-G](?:#|b|♯|♭)?)?)$/;
const COMMENT_LINE = /^\s*[（(][^()（）]*[)）]\s*$/;

function isNoteLikeToken(raw: string): boolean {
  return NOTE_TOKEN.test(raw) || DASH_TOKEN.test(raw);
}

/** 一行文字是不是簡譜：有小節線，或每個字都是音符、延音。 */
export function isScoreLine(line: string): boolean {
  const s = normalizeJianpuText(line).trim();
  if (!s) return false;
  if (s.includes("|")) return true;
  const tokens = s.split(/[\s_]+/).filter(Boolean);
  return tokens.length > 0 && tokens.every(isNoteLikeToken);
}

/** 和弦行：每個字都是和弦名稱，例如 C、Am、E7、G7、N.C */
export function isChordLine(line: string): boolean {
  const tokens = normalizeJianpuText(line).trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => CHORD_TOKEN.test(t));
}

export type LineKind = "blank" | "score" | "chord" | "comment" | "text";

export function classifyLine(line: string): LineKind {
  if (!line.trim()) return "blank";
  if (isScoreLine(line)) return "score";
  if (COMMENT_LINE.test(line)) return "comment";
  if (isChordLine(line)) return "chord";
  return "text";
}

/** 簡譜常把同一拍的兩個音寫在一起（例如 35、65），載入前拆成 3_5、6_5 */
function splitAdjacentNotes(line: string): string {
  return line
    .split(SEPARATOR)
    .map((part, idx) =>
      idx % 2 === 1
        ? part
        : part.replace(/\S+/g, (tok) =>
            /^(?:[0-7][',]*){2,4}$/.test(tok) ? (tok.match(/[0-7][',]*/g) ?? [tok]).join("_") : tok,
          ),
    )
    .join("");
}

/** 只留下簡譜行，和弦、標題、說明與歌詞都不會混進音符。 */
export function extractScoreLines(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => normalizeJianpuText(l))
    .filter((l) => isScoreLine(l))
    .map(splitAdjacentNotes)
    .join("\n");
}

function displayWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    w += c >= 0x2e80 || (c >= 0xff00 && c <= 0xffef) ? 2 : 1;
  }
  return w;
}

function padEndWidth(s: string, width: number): string {
  return s + " ".repeat(Math.max(0, width - displayWidth(s)));
}

function lyricUnits(line: string): string[] {
  const t = line.trim();
  if (!t) return [];
  const words = t.split(/\s+/);
  if (words.length > 1) return words;
  return Array.from(t);
}

export interface SheetCell {
  kind: "beat" | "bar";
  text: string;
  start: number;
}

function toCells(scoreLine: string): SheetCell[] {
  const cells: SheetCell[] = [];
  for (const m of scoreLine.matchAll(BEAT_OR_BAR)) {
    const text = m[0];
    cells.push({ kind: /^[|:]/.test(text) ? "bar" : "beat", text, start: m.index ?? 0 });
  }
  return cells;
}

function isSounding(c: SheetCell): boolean {
  return c.kind === "beat" && /[1-7]/.test(c.text);
}

export interface SheetResult {
  text: string;
  notes: string[];
}

/**
 * 整理成像原譜：一行譜，下面接歌詞，歌詞依序對準有聲音的拍。
 * 和弦行不會留下。標題、調號這類說明行照原樣保留，(第一行) 這類括號說明會去掉。
 * 歌詞用空白分開時，一組算一個字；沒有空白時，一個字算一個。
 */
export function formatScoreSheet(text: string): SheetResult {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  const notes: string[] = [];
  let scoreNo = 0;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const kind = classifyLine(raw);
    if (kind === "blank" || kind === "chord" || kind === "comment") {
      i += 1;
      continue;
    }
    if (kind !== "score") {
      out.push(raw.trimEnd());
      i += 1;
      continue;
    }

    scoreNo += 1;
    const cells = toCells(splitAdjacentNotes(normalizeJianpuText(raw)));
    const verses: string[][] = [];
    i += 1;
    while (i < lines.length) {
      const k = classifyLine(lines[i]);
      if (k === "score" || k === "comment") break;
      if (k === "text") verses.push(lyricUnits(lines[i]));
      i += 1;
    }

    const soundingIndexes = cells.map((c, idx) => (isSounding(c) ? idx : -1)).filter((n) => n >= 0);

    const unitAt: (string | undefined)[][] = verses.map((units, vi) => {
      const row: (string | undefined)[] = new Array(cells.length).fill(undefined);
      units.forEach((u, k) => {
        const at = soundingIndexes[k];
        if (at !== undefined) row[at] = u;
      });
      if (units.length > soundingIndexes.length) {
        notes.push(`第 ${scoreNo} 行譜的歌詞第 ${vi + 1} 段有 ${units.length} 個字，但只有 ${soundingIndexes.length} 個有聲音的拍，多的字已略過。`);
      } else if (units.length < soundingIndexes.length) {
        notes.push(`第 ${scoreNo} 行譜的歌詞第 ${vi + 1} 段只有 ${units.length} 個字，少於 ${soundingIndexes.length} 個有聲音的拍，後面的拍沒有歌詞。`);
      }
      return row;
    });

    const widths = cells.map((c, idx) => {
      let w = displayWidth(c.text);
      for (const row of unitAt) w = Math.max(w, displayWidth(row[idx] ?? ""));
      return w;
    });

    out.push(cells.map((c, idx) => padEndWidth(c.text, widths[idx])).join(" ").trimEnd());
    for (const row of unitAt) {
      const lyric = cells
        .map((c, idx) => (c.kind === "bar" ? " ".repeat(widths[idx]) : padEndWidth(row[idx] ?? "", widths[idx])))
        .join(" ")
        .trimEnd();
      if (lyric) out.push(lyric);
    }
    out.push("");
  }

  while (out.length && out[out.length - 1] === "") out.pop();
  return { text: out.join("\n"), notes: notes.slice(0, 6) };
}

const BAR_TOKEN = /^(?:\|\|:|\|:|:\|\||:\||\|\||\|)$/;

function isMusicToken(tok: string): boolean {
  if (BAR_TOKEN.test(tok)) return true;
  if (/^(?:[#bn]?[0-7][',]*\.?){2,4}$/.test(tok)) return true;
  return tok.split("_").every((p) => p !== "" && isNoteLikeToken(p));
}

/** 貼上的內容是不是被智慧鏡頭一個字一行直著輸出 */
export function looksVertical(text: string): boolean {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const scoreLines = lines.filter((l) => classifyLine(l) === "score");
  if (scoreLines.length < 6) return false;
  const short = scoreLines.filter((l) => normalizeJianpuText(l).split(/[\s_|]+/).filter(Boolean).length <= 2);
  return short.length / scoreLines.length >= 0.6;
}

/**
 * 智慧鏡頭常把譜一個字一行直著輸出。這裡把所有字拆開，
 * 音符、小節線依序收成一條，歌詞依序收成另一條，和弦直接丟掉，
 * 再每 barsPerRow 個小節排成一行，歌詞接在該行下面，由左而右。
 */
export function reflowVerticalScore(text: string, barsPerRow: number): SheetResult {
  const perRow = Math.max(1, Math.min(16, Math.round(barsPerRow)));
  const header: string[] = [];
  const music: string[] = [];
  const lyrics: string[] = [];
  let started = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = normalizeJianpuText(rawLine).trim();
    if (!line) continue;
    if (COMMENT_LINE.test(line)) continue;
    const parts = line.split(SEPARATOR).flatMap((p, idx) => (idx % 2 === 1 ? [p] : p.split(/\s+/).filter(Boolean)));
    const allMusic = parts.length > 0 && parts.every(isMusicToken);
    if (allMusic) {
      started = true;
      for (const p of parts) {
        if (BAR_TOKEN.test(p)) music.push(p);
        else for (const q of p.split("_")) music.push(q);
      }
      continue;
    }
    if (isChordLine(line)) continue;
    if (!started) {
      header.push(rawLine.trimEnd());
      continue;
    }
    for (const w of line.split(/\s+/).filter(Boolean)) {
      if (/[^\u0000-\u00ff]/.test(w)) lyrics.push(...Array.from(w));
      else lyrics.push(w);
    }
  }

  const notes: string[] = [];
  const out: string[] = [...header];

  const rows: string[][] = [];
  let row: string[] = [];
  let beatsSinceBar = 0;
  let bars = 0;
  for (const tok of music) {
    row.push(tok);
    if (BAR_TOKEN.test(tok)) {
      if (beatsSinceBar > 0) {
        bars += 1;
        beatsSinceBar = 0;
        if (bars >= perRow && !/^\|\|?:$|^\|:$/.test(tok)) {
          rows.push(row);
          row = [];
          bars = 0;
        }
      }
    } else {
      beatsSinceBar += 1;
    }
  }
  if (row.some((t) => !BAR_TOKEN.test(t))) rows.push(row);

  let li = 0;
  rows.forEach((r) => {
    out.push(r.join(" "));
    const sounding = r.filter((t) => !BAR_TOKEN.test(t) && /[1-7]/.test(t)).length;
    const take = lyrics.slice(li, li + sounding);
    li += take.length;
    if (take.length) out.push(take.join(" "));
  });

  if (li < lyrics.length) notes.push(`還有 ${lyrics.length - li} 個歌詞字沒有對到譜上的拍，已略過。`);
  if (!rows.length) notes.push("沒有找到音符，請確認貼上的內容。");

  const sheet = formatScoreSheet(out.join("\n"));
  return { text: sheet.text, notes: [...notes, ...sheet.notes].slice(0, 6) };
}

export interface ParsedCell extends SheetCell {
  lyrics: string[];
}

export type ParsedRow =
  | { type: "score"; lineIndex: number; line: string; cells: ParsedCell[]; verses: number }
  | { type: "text"; lineIndex: number; text: string };

/** 把貯存區的文字解析成一行一行的譜（含歌詞），供簡譜編輯區顯示。和弦行不顯示。 */
export function parseSheet(text: string): ParsedRow[] {
  const lines = text.split(/\r?\n/);
  const rows: ParsedRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const kind = classifyLine(raw);
    if (kind === "blank" || kind === "chord" || kind === "comment") {
      i += 1;
      continue;
    }
    if (kind !== "score") {
      rows.push({ type: "text", lineIndex: i, text: raw.trim() });
      i += 1;
      continue;
    }
    const line = splitAdjacentNotes(normalizeJianpuText(raw));
    const cells: ParsedCell[] = toCells(line).map((c) => ({ ...c, lyrics: [] }));
    const sounding = cells.map((c, idx) => (isSounding(c) ? idx : -1)).filter((n) => n >= 0);
    const verses: string[][] = [];
    const lineIndex = i;
    i += 1;
    while (i < lines.length) {
      const k = classifyLine(lines[i]);
      if (k === "score" || k === "comment") break;
      if (k === "text") verses.push(lyricUnits(lines[i]));
      i += 1;
    }
    verses.forEach((units) => {
      units.forEach((u, k) => {
        const at = sounding[k];
        if (at !== undefined) cells[at].lyrics.push(u);
      });
    });
    rows.push({ type: "score", lineIndex, line, cells, verses: verses.length });
  }
  return rows;
}

export type NoteOp = "octUp" | "octDown" | "dot" | "sharp" | "flat" | { digit: number };

/** 修改一拍裡的某一個音；不是音符（例如延音線）就原樣回傳。 */
export function editBeatNote(beat: string, noteIndex: number, op: NoteOp): string {
  const parts = beat.split("_");
  const at = Math.min(Math.max(noteIndex, 0), parts.length - 1);
  const m = NOTE_TOKEN.exec(parts[at]);
  if (!m) return beat;
  let acc = m[1];
  let digit = m[2];
  let oct = (m[3].match(/'/g)?.length ?? 0) - (m[3].match(/,/g)?.length ?? 0);
  let dot = m[4] === ".";
  const tail = m[5] ? `*${m[5]}` : "";
  if (op === "octUp") oct = Math.min(2, oct + 1);
  else if (op === "octDown") oct = Math.max(-2, oct - 1);
  else if (op === "dot") dot = !dot;
  else if (op === "sharp") acc = acc === "#" ? "" : "#";
  else if (op === "flat") acc = acc === "b" ? "" : "b";
  else digit = String(op.digit);
  const octText = oct > 0 ? "'".repeat(oct) : ",".repeat(-oct);
  parts[at] = `${acc}${digit}${octText}${dot ? "." : ""}${tail}`;
  return parts.join("_");
}
