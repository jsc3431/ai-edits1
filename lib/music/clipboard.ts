import { useSyncExternalStore } from "react";
import { clone } from "./notation";
import type { CellKey, Project } from "./types";

export type Clip =
  | { kind: "beat"; key: CellKey; value: string }
  | { kind: "measure"; cells: Partial<Record<CellKey, string[]>> }
  | { kind: "item"; slot: string; ids: string[]; len: number };

let current: Clip | null = null;
const listeners = new Set<() => void>();

export function setClip(next: Clip | null) {
  current = next;
  listeners.forEach((l) => l());
}

export function useClip(): Clip | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => null,
  );
}

export function readMeasure(p: Project, m: number): Clip {
  const n = p.timeNum;
  const cells: Partial<Record<CellKey, string[]>> = {};
  for (const key of Object.keys(p.cells) as CellKey[]) {
    const src = p.cells[key] ?? {};
    const row: string[] = [];
    for (let b = 0; b < n; b++) row.push(src[m * n + b] ?? "");
    if (row.some(Boolean)) cells[key] = row;
  }
  return { kind: "measure", cells };
}

export function clearMeasureAll(p: Project, m: number): Project {
  const n = p.timeNum;
  const next = clone(p);
  for (const key of Object.keys(next.cells) as CellKey[]) {
    const map = next.cells[key];
    if (!map) continue;
    for (let b = 0; b < n; b++) delete map[m * n + b];
  }
  next.updatedAt = Date.now();
  return next;
}

export function writeMeasure(p: Project, m: number, clip: Extract<Clip, { kind: "measure" }>): Project {
  if (m < 0 || m >= p.measures) return p;
  const n = p.timeNum;
  const next = clearMeasureAll(p, m);
  for (const [key, row] of Object.entries(clip.cells) as [CellKey, string[]][]) {
    const map = (next.cells[key] ??= {});
    row.slice(0, n).forEach((v, b) => {
      if (v) map[m * n + b] = v;
    });
  }
  return next;
}

export function writeBeat(p: Project, key: CellKey, idx: number, value: string): Project {
  const next = clone(p);
  const map = (next.cells[key] ??= {});
  if (value.trim()) map[idx] = value.trim();
  else delete map[idx];
  next.updatedAt = Date.now();
  return next;
}
