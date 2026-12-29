import { newProject } from "./notation";
import { loadIndex, loadWork, saveWork } from "./storage";
import type { Project } from "./types";

const FORMAT = "jsc343-backup";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_WORKS = 200;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export async function buildBackup(): Promise<{ blob: Blob; count: number }> {
  const index = await loadIndex();
  const works: Project[] = [];
  for (const meta of index) {
    const p = await loadWork(meta.id);
    if (p) works.push(p);
  }
  const body = JSON.stringify({ format: FORMAT, version: 1, exportedAt: Date.now(), works });
  return { blob: new Blob([body], { type: "application/json" }), count: works.length };
}

function toProject(raw: unknown): Project | null {
  if (!isRecord(raw) || typeof raw.name !== "string" || !isRecord(raw.cells)) return null;
  const base = newProject();
  const pick = <T,>(v: unknown, fallback: T): T => (isRecord(v) ? (v as T) : fallback);
  const num = (v: unknown, fallback: number, min: number, max: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
  return {
    ...base,
    name: raw.name.slice(0, 40) || base.name,
    key: typeof raw.key === "string" ? raw.key.slice(0, 2) : base.key,
    semitone: num(raw.semitone, base.semitone, -1, 1),
    timeNum: num(raw.timeNum, base.timeNum, 1, 12),
    timeDen: num(raw.timeDen, base.timeDen, 2, 8),
    groove: typeof raw.groove === "string" ? raw.groove : base.groove,
    bpm: num(raw.bpm, base.bpm, 30, 260),
    dance: typeof raw.dance === "string" ? raw.dance : base.dance,
    pack: typeof raw.pack === "string" ? raw.pack : base.pack,
    measures: num(raw.measures, base.measures, 1, 400),
    sections: pick(raw.sections, base.sections),
    cells: pick(raw.cells, base.cells),
    transition: pick(raw.transition, base.transition),
    spans: pick(raw.spans, base.spans),
    resonance: pick(raw.resonance, base.resonance),
    field: pick(raw.field, base.field),
    id: base.id,
    updatedAt: Date.now(),
  };
}

export async function restoreBackup(file: File): Promise<{ ok: number; failed: number }> {
  if (file.size > MAX_FILE_BYTES) throw new Error("wRestoreBad");
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("wRestoreBad");
  }
  if (!isRecord(data) || data.format !== FORMAT || !Array.isArray(data.works)) {
    throw new Error("wRestoreBad");
  }
  let ok = 0;
  let failed = 0;
  for (const raw of data.works.slice(0, MAX_WORKS)) {
    const project = toProject(raw);
    if (!project) {
      failed += 1;
      continue;
    }
    try {
      await saveWork(project);
      ok += 1;
    } catch {
      failed += 1;
    }
  }
  return { ok, failed };
}
