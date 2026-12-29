import type { CellKey, Project } from "./types";
import { applyCompose, type ComposeResult, type ComposeSection } from "./import";

const PRESERVED_CELLS: CellKey[] = ["insert", "resonance", "annUpper", "annLower"];

function trackText(p: Project, key: CellKey, from: number, to: number, empty: string): string {
  const n = p.timeNum;
  const measures: string[] = [];
  for (let m = from; m <= to; m++) {
    const beats: string[] = [];
    for (let b = 0; b < n; b++) beats.push(p.cells[key]?.[m * n + b]?.trim() || empty);
    measures.push(beats.join(" "));
  }
  const text = measures.join(" | ");
  return measures.every((x) => x.split(" ").every((t) => t === empty)) ? "" : text;
}

function spanIds(spans: { start: number; end: number; ids: string[] }[], m: number): string[] {
  return spans.find((s) => s.start <= m && m <= s.end)?.ids ?? [];
}

export function describeProject(p: Project): ComposeResult {
  const starts = Array.from(new Set([0, ...Object.keys(p.sections).map(Number)]))
    .filter((m) => m >= 0 && m < p.measures)
    .sort((a, b) => a - b);
  const sections: ComposeSection[] = starts.map((start, i) => {
    const end = (starts[i + 1] ?? p.measures) - 1;
    return {
      id: p.sections[start] ?? "",
      lower: trackText(p, "lower", start, end, "0"),
      upper: trackText(p, "upper", start, end, "0"),
      lyrics: trackText(p, "lyrics", start, end, "_"),
      upperInst: spanIds(p.spans.upper, start),
      lowerInst: spanIds(p.spans.lower, start),
    };
  });
  return { title: p.name, key: p.key, timeSig: `${p.timeNum}/${p.timeDen}`, bpm: p.bpm, sections };
}

export function applyEdit(p: Project, r: ComposeResult): Project {
  const next = applyCompose(p, r);
  const cells = { ...next.cells };
  for (const k of PRESERVED_CELLS) if (p.cells[k]) cells[k] = { ...p.cells[k] };
  return { ...next, cells, transition: { ...p.transition }, resonance: p.resonance, dance: p.dance, pack: p.pack };
}
