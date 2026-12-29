"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, ScanSearch, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INSTRUMENTS, PACKS } from "@/lib/music/catalog";
import { applyScan, checkScan, type ScanMeasure, type ScanResult, type ScanTarget } from "@/lib/music/import";
import { splitLines } from "@/lib/music/split-lines";
import { bumpStat } from "@/lib/music/storage";
import type { Project } from "@/lib/music/types";

type Stage = "idle" | "fix" | "read" | "review";

async function enhanceImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("load"));
      img.src = url;
    });
    let maxSide = 3000;
    let quality = 0.9;
    for (let tries = 0; tries < 4; tries++) {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("ctx");
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      const hist = new Uint32Array(256);
      for (let i = 0; i < px.length; i += 4) {
        const g = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0;
        px[i] = g;
        hist[g]++;
      }
      const total = w * h;
      let acc = 0;
      let lo = 0;
      let hi = 255;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= total * 0.03) {
          lo = v;
          break;
        }
      }
      acc = 0;
      for (let v = 255; v >= 0; v--) {
        acc += hist[v];
        if (acc >= total * 0.2) {
          hi = v;
          break;
        }
      }
      const range = Math.max(30, hi - lo);
      for (let i = 0; i < px.length; i += 4) {
        const out = Math.max(0, Math.min(255, ((px[i] - lo) / range) * 255));
        px[i] = px[i + 1] = px[i + 2] = out;
      }
      ctx.putImageData(data, 0, 0);
      const out = canvas.toDataURL("image/jpeg", quality);
      if (out.length < 7_500_000) return out;
      maxSide = Math.round(maxSide * 0.8);
      quality = Math.max(0.7, quality - 0.05);
    }
    throw new Error("too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function postScan(body: unknown, ms: number): Promise<ScanResult> {
  const res = await fetch("/api/ai/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as ScanResult;
}

// 只在很快就失敗時重試一次；已等很久才失敗就不再重試，避免總時間翻倍
async function scanOne(body: unknown, ms = 280_000): Promise<ScanResult | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const t0 = Date.now();
    try {
      return await postScan(body, ms);
    } catch {
      if (Date.now() - t0 > 60_000) return null;
    }
  }
  return null;
}

type Limit = <T>(fn: () => Promise<T>) => Promise<T>;

function makeLimiter(max: number): Limit {
  let active = 0;
  const queue: (() => void)[] = [];
  return async (fn) => {
    if (active >= max) await new Promise<void>((r) => queue.push(r));
    active++;
    try {
      return await fn();
    } finally {
      active--;
      queue.shift()?.();
    }
  };
}

interface Progress {
  done: number;
  total: number;
  report: () => void;
}

const hasMeasures = (x: ScanResult | null): x is ScanResult => !!x && (x.upper?.length ?? 0) + (x.lower?.length ?? 0) > 0;

// 先整張分析結構，再把每一行裁切放大、同時逐行辨識，最後依序接回整首；分行失敗時退回整張掃描
async function scanPhoto(clean: string, limit: Limit, prog: Progress): Promise<{ result: ScanResult | null; failedLines: number }> {
  let lines: string[] | null = null;
  try {
    lines = await splitLines(clean);
  } catch {
    lines = null;
  }
  const whole = async () => {
    prog.total += 1;
    prog.report();
    const r = await limit(() => scanOne({ image: clean }));
    prog.done += 1;
    prog.report();
    return { result: r, failedLines: 0 };
  };
  if (!lines) return whole();

  prog.total += lines.length + 1;
  prog.report();
  const struct = await limit(() => scanOne({ image: clean, structOnly: true }, 100_000));
  prog.done += 1;
  prog.report();

  const total = lines.length;
  const parts = await Promise.all(
    lines.map((img, index) =>
      limit(async () => {
        const r = await scanOne({ image: img, strip: { index, total, timeSig: struct?.timeSig, key: struct?.key } }, 200_000);
        prog.done += 1;
        prog.report();
        return r;
      }),
    ),
  );
  const good = parts.filter(hasMeasures);
  if (!good.length) return whole();

  const merged = mergeScans(good);
  const head = struct ? { key: struct.key, timeSig: struct.timeSig, bpm: struct.bpm, verses: struct.verses, startBeat: struct.startBeat, structure: struct.structure, stages: struct.stages } : {};
  const result = { ...merged, ...Object.fromEntries(Object.entries(head).filter(([, v]) => v !== undefined)) } as ScanResult;
  return { result, failedLines: parts.filter((x) => !x).length };
}

function cleanMeasures(rows: unknown): ScanMeasure[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((m) => {
    const x = (m ?? {}) as Partial<ScanMeasure>;
    const beats = Array.isArray(x.beats) ? x.beats : [];
    return {
      beats: beats.map((b) => ({ n: String(b?.n ?? ""), c: typeof b?.c === "number" ? b.c : 1 })),
      codes: Array.isArray(x.codes) ? x.codes.map(String) : [],
      lyrics: Array.isArray(x.lyrics) ? x.lyrics : [],
    };
  });
}

function cleanScan(r: ScanResult): ScanResult {
  const stages = Array.isArray(r.stages)
    ? r.stages.filter((s) => s && typeof s.from === "number" && typeof s.to === "number" && typeof s.kind === "string")
    : [];
  return { ...r, upper: cleanMeasures(r.upper), lower: cleanMeasures(r.lower), insert: cleanMeasures(r.insert), stages };
}

function mergeScans(rawList: ScanResult[]): ScanResult {
  const list = rawList.map(cleanScan);
  if (list.length === 1) return list[0];
  const num = Number(/^(\d+)/.exec(list[0].timeSig ?? "4/4")?.[1]) || 4;
  const blank = (): ScanMeasure => ({ beats: Array.from({ length: num }, () => ({ n: "", c: 1 })), codes: [], lyrics: [] });
  const out: ScanResult = { ...list[0], upper: [], lower: [], insert: [], stages: [] };
  const has = { upper: false, lower: false, insert: false };
  let base = 0;
  for (const page of list) {
    const len = Math.max(page.upper?.length ?? 0, page.lower?.length ?? 0);
    for (const line of ["upper", "lower", "insert"] as const) {
      const rows = page[line] ?? [];
      if (rows.length) has[line] = true;
      const target = out[line] ?? [];
      for (let i = 0; i < len; i++) target.push(rows[i] ?? blank());
      out[line] = target;
    }
    for (const st of page.stages ?? []) out.stages?.push({ ...st, from: st.from + base, to: st.to + base });
    base += len;
  }
  for (const line of ["upper", "lower", "insert"] as const) if (!has[line]) out[line] = [];
  return out;
}

type StageKind = "intro" | "main" | "inter" | "outro";
interface HintPos {
  m: string;
  b: string;
  n: string;
}
interface HintRange {
  from: HintPos;
  to: HintPos;
}
interface HintStage {
  id: number;
  kind: StageKind;
  range: HintRange;
  family: string;
  instrument: string;
  jumps: HintRange[];
}
interface HintCheck {
  on: boolean;
  note: string;
}
export interface ScanHints {
  stages: HintStage[];
  octave: HintCheck;
  dot: HintCheck;
  beam: HintCheck;
  bar: HintCheck;
}

const STAGE_NAME: Record<StageKind, string> = { intro: "前奏", main: "主樂", inter: "間奏", outro: "結尾" };
const FAMILY_NAME: Record<string, string> = { cn: "中國樂器", west: "西洋樂器", mix: "中西樂器", perc: "打擊樂器" };

let nextStageId = 1;
const emptyPos = (): HintPos => ({ m: "", b: "", n: "" });
const emptyRange = (): HintRange => ({ from: emptyPos(), to: emptyPos() });
const newStage = (kind: StageKind): HintStage => ({ id: nextStageId++, kind, range: emptyRange(), family: "", instrument: "", jumps: [] });

function makeHints(): ScanHints {
  return {
    stages: [newStage("intro"), newStage("main"), newStage("outro")],
    octave: { on: true, note: "" },
    dot: { on: true, note: "" },
    beam: { on: true, note: "" },
    bar: { on: true, note: "" },
  };
}

export interface ScanSession {
  stage: Stage;
  busy: boolean;
  image: string | null;
  result: ScanResult | null;
  target: ScanTarget;
  start: number;
  err: string;
  progress: string;
  setTarget: (t: ScanTarget) => void;
  setStart: (n: number) => void;
  pick: (files: File[]) => Promise<boolean>;
  pickWithText: (file: File, text: string) => Promise<boolean>;
  rescan: () => Promise<boolean>;
  recheck: (hints?: ScanHints) => Promise<boolean>;
  rescanMeasure: (m: number) => Promise<boolean>;
  editBeat: (line: "upper" | "lower", mi: number, bi: number, value: string) => void;
  reapply: () => void;
}

export function useScanSession(setProject: (fn: (p: Project) => Project) => void, notify: (m: string) => void): ScanSession {
  const [stage, setStage] = useState<Stage>("idle");
  const [images, setImages] = useState<string[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const image = images[0] ?? preview;
  const [result, setResult] = useState<ScanResult | null>(null);
  const [target, setTarget] = useState<ScanTarget>("lower");
  const [start, setStart] = useState(1);
  const [err, setErr] = useState("");
  const [progress, setProgress] = useState("");

  const run = useCallback(
    async (cleans: string[], opts?: { recheck?: boolean; hints?: ScanHints; range?: { from: number; to: number }; pasted?: string }): Promise<boolean> => {
      setErr("");
      setStage("read");
      const fresh = !opts || !!opts.pasted;
      const prev = opts && !opts.pasted ? result : null;
      let failedPages = 0;
      let failedLines = 0;
      setProgress("");
      try {
        let r: ScanResult | null;
        if (opts?.pasted) {
          r = await scanOne({ image: cleans[0], pasted: opts.pasted });
        } else if (opts) {
          r = await scanOne({ image: cleans[0], recheck: opts.recheck, hints: opts.hints, range: opts.range, previous: prev ?? undefined });
        } else {
          const limit = makeLimiter(4);
          const prog: Progress = { done: 0, total: 0, report: () => setProgress(`已完成 ${prog.done} / ${prog.total}`) };
          const all = await Promise.all(cleans.map((c) => scanPhoto(c, limit, prog)));
          const good = all.map((x) => x.result).filter(hasMeasures);
          failedPages = cleans.length - good.length;
          failedLines = all.reduce((n, x) => n + x.failedLines, 0);
          r = good.length ? mergeScans(good) : null;
        }
        if (!r) throw new Error("empty");
        r = cleanScan(r);
        if (opts?.range && prev) {
          const from = opts.range.from - 1;
          const merged: ScanResult = { ...prev };
          for (const line of ["upper", "lower", "insert"] as const) {
            const part = r[line] ?? [];
            if (!part.length) continue;
            const arr = [...(prev[line] ?? [])];
            part.forEach((m, i) => {
              arr[from + i] = m;
            });
            merged[line] = arr;
          }
          r = merged;
        }
        if ((r.upper?.length ?? 0) === 0 && (r.lower?.length ?? 0) === 0) throw new Error("empty");
        const t: ScanTarget = !fresh ? target : (r.upper?.length ?? 0) > 0 && (r.lower?.length ?? 0) > 0 ? "dual" : "lower";
        const from0 = !fresh ? start - 1 : 0;
        const final = r;
        setResult(final);
        setTarget(t);
        if (fresh) setStart(1);
        setProject((p) => applyScan(p, final, t, from0));
        setStage("review");
        bumpStat("scans");
        bumpStat("ai");
        notify(
          opts?.pasted
            ? "AI 已對照照片補修文字並匯入十二軌，請再人工檢查修改"
            : opts?.range
            ? `已重新掃描第 ${opts.range.from} 小節並更新`
            : opts?.recheck
              ? "AI 已重新校正整張譜，請看照片預覽下方的檢查結果"
              : failedPages > 0
                ? `已完成掃描，但有 ${failedPages} 張照片沒有辨識成功，請單獨重掃那一張`
                : failedLines > 0
                  ? `已完成掃描，但有 ${failedLines} 行沒有辨識成功，小節數可能少於譜面，請按「重新掃描照片」再試`
                  : cleans.length > 1
                  ? `AI 已完成 ${cleans.length} 張照片掃描，並依序接成一首曲子`
                  : "AI 已完成整張掃描並自動分軌入軌，請看照片預覽下方的檢查結果",
        );
        return true;
      } catch {
        setErr(!fresh ? "這次重新掃描失敗，已保留原本的內容，請再試一次。" : "這次掃描沒有成功，可能是照片不夠清晰、網路太慢或辨識逾時。請換一張更清晰、光線均勻的照片，或一次只掃一張再試。");
        setStage(opts && result ? "review" : "idle");
        return false;
      }
    },
    [result, target, start, setProject, notify],
  );

  const pick = useCallback(
    async (files: File[]) => {
      if (!files.length) return false;
      setErr("");
      setResult(null);
      setImages([]);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(files[0]);
      });
      setStage("fix");
      try {
        const cleans = await Promise.all(files.slice(0, 3).map(enhanceImage));
        setImages(cleans);
        return await run(cleans);
      } catch {
        setErr("無法讀取這張照片，請換一張再試。");
        setStage("idle");
        return false;
      }
    },
    [run],
  );

  const pickWithText = useCallback(
    async (file: File, text: string) => {
      setErr("");
      setResult(null);
      setImages([]);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(file);
      });
      setStage("fix");
      try {
        const clean = await enhanceImage(file);
        setImages([clean]);
        return await run([clean], { pasted: text });
      } catch {
        setErr("無法讀取這張照片，請換一張再試。");
        setStage("idle");
        return false;
      }
    },
    [run],
  );

  const editBeat = useCallback((line: "upper" | "lower", mi: number, bi: number, value: string) => {
    setResult((r) => {
      if (!r) return r;
      const rows: ScanMeasure[] = (r[line] ?? []).map((m, i) =>
        i === mi ? { ...m, beats: m.beats.map((b, j) => (j === bi ? { n: value, c: 1 } : b)) } : m,
      );
      return { ...r, [line]: rows };
    });
  }, []);

  return {
    stage,
    busy: stage === "fix" || stage === "read",
    image,
    result,
    target,
    start,
    err,
    progress,
    setTarget,
    setStart,
    pick,
    pickWithText,
    rescan: () => (images.length ? run(images) : Promise.resolve(false)),
    recheck: (hints) => (images.length && result ? (images.length === 1 ? run(images, { recheck: true, hints }) : run(images)) : Promise.resolve(false)),
    rescanMeasure: (m) => {
      if (images.length > 1) {
        setErr("一次掃描多張照片時，無法只重掃單一小節，請按「重新掃描照片」。");
        return Promise.resolve(false);
      }
      return images.length && result ? run(images, { range: { from: m + 1, to: m + 1 } }) : Promise.resolve(false);
    },
    editBeat,
    reapply: () => {
      if (!result) return;
      const r = result;
      setProject((p) => applyScan(p, r, target, start - 1));
      notify("已依指定軌道載入，歌詞、插入音串與反覆記號已分別進入對應軌");
    },
  };
}

export function ElapsedTimer() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 250);
    return () => window.clearInterval(id);
  }, []);
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return <span className="rounded bg-secondary px-2 py-0.5 font-mono text-sm tabular-nums text-foreground" aria-label={`已掃描 ${sec} 秒`}>{mm}:{ss}</span>;
}

const lineName = { upper: "上音軌", lower: "下音軌", insert: "插入音串" } as const;

function PosFields({ label, value, onChange }: { label: string; value: HintPos; onChange: (p: HintPos) => void }) {
  const field = (k: keyof HintPos, unit: string) => (
    <label className="flex items-center gap-0.5">
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        max={9999}
        value={value[k]}
        onChange={(e) => onChange({ ...value, [k]: e.target.value.slice(0, 4) })}
        className="h-8 w-12 px-1 text-center text-sm"
        aria-label={`${label}${unit}`}
      />
      <span className="text-xs text-muted-foreground">{unit}</span>
    </label>
  );
  return (
    <div className="flex items-center gap-1">
      {field("m", "節")}
      {field("b", "拍")}
      {field("n", "音")}
    </div>
  );
}

function RangeFields({ label, value, onChange }: { label: string; value: HintRange; onChange: (r: HintRange) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
      <PosFields label={`${label}起點`} value={value.from} onChange={(p) => onChange({ ...value, from: p })} />
      <span className="text-sm text-muted-foreground" aria-hidden="true">～</span>
      <PosFields label={`${label}終點`} value={value.to} onChange={(p) => onChange({ ...value, to: p })} />
    </div>
  );
}

function StageCard({
  stage,
  label,
  jumpLabel,
  onChange,
  onRemove,
}: {
  stage: HintStage;
  label: string;
  jumpLabel: string;
  onChange: (s: HintStage) => void;
  onRemove: () => void;
}) {
  const pack = PACKS.find((p) => p.id === stage.family);
  const instruments = pack ? INSTRUMENTS.filter(pack.filter) : [];
  const canJump = stage.kind === "main" || stage.kind === "inter";
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-2">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">{label}</span>
        {canJump && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto h-8"
            disabled={stage.jumps.length >= 6}
            onClick={() => onChange({ ...stage, jumps: [...stage.jumps, emptyRange()] })}
          >
            <Plus className="size-4" />
            跳轉
          </Button>
        )}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={`size-8 shrink-0 ${canJump ? "" : "ml-auto"}`}
          onClick={onRemove}
          aria-label={`刪除${label}`}
        >
          <X className="size-4" />
        </Button>
      </div>
      <RangeFields label={label} value={stage.range} onChange={(r) => onChange({ ...stage, range: r })} />
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={stage.family || "none"}
          onValueChange={(v) => onChange({ ...stage, family: v === "none" ? "" : v, instrument: "" })}
        >
          <SelectTrigger className="h-8 w-32 text-sm" aria-label={`${label}樂器種類`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">種類</SelectItem>
            {PACKS.map((p) => (
              <SelectItem key={p.id} value={p.id}>{FAMILY_NAME[p.id] ?? p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={stage.instrument || "none"}
          disabled={!pack}
          onValueChange={(v) => onChange({ ...stage, instrument: v === "none" ? "" : v })}
        >
          <SelectTrigger className="h-8 w-32 text-sm" aria-label={`${label}樂器名稱`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">名稱</SelectItem>
            {instruments.map((i) => (
              <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {stage.jumps.map((j, i) => (
        <div key={i} className="flex items-start gap-2 border-t border-dashed border-border pt-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{jumpLabel}</span>
            <RangeFields
              label={`${label}${jumpLabel}`}
              value={j}
              onChange={(r) => onChange({ ...stage, jumps: stage.jumps.map((x, k) => (k === i ? r : x)) })}
            />
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            onClick={() => onChange({ ...stage, jumps: stage.jumps.filter((_, k) => k !== i) })}
            aria-label={`刪除${label}${jumpLabel}`}
          >
            <X className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}

function CheckRow({ label, hint, value, onChange }: { label: string; hint: string; value: HintCheck; onChange: (v: HintCheck) => void }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border p-2">
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.on}
          onChange={(e) => onChange({ ...value, on: e.target.checked })}
          className="mt-1 size-4 shrink-0 accent-primary"
        />
        <span className="min-w-0">
          <span className="font-medium">{label}</span>
          <span className="block text-xs text-muted-foreground">{hint}</span>
        </span>
      </label>
      {value.on && (
        <Input
          value={value.note}
          onChange={(e) => onChange({ ...value, note: e.target.value.slice(0, 200) })}
          placeholder="補充（可不填），例：第 12 小節的低音點在數字下方"
          className="h-8 text-sm"
          aria-label={`${label}補充`}
        />
      )}
    </div>
  );
}

function RecheckForm({ scan }: { scan: ScanSession }) {
  const [h, setH] = useState<ScanHints>(makeHints);
  const set = <K extends keyof ScanHints>(k: K, v: ScanHints[K]) => setH((x) => ({ ...x, [k]: v }));
  const counts: Record<StageKind, number> = { intro: 0, main: 0, inter: 0, outro: 0 };
  const rows = h.stages.map((s) => {
    counts[s.kind] += 1;
    const n = counts[s.kind];
    const numbered = s.kind === "main" || s.kind === "inter";
    return { stage: s, label: numbered ? `${STAGE_NAME[s.kind]}${n}` : STAGE_NAME[s.kind], jumpLabel: numbered ? `跳轉${n}` : "跳轉" };
  });
  const addStage = (kind: StageKind) =>
    setH((x) => {
      if ((kind === "intro" || kind === "outro") && x.stages.some((s) => s.kind === kind)) return x;
      const list = [...x.stages];
      const s = newStage(kind);
      if (kind === "intro") list.unshift(s);
      else if (kind === "outro") list.push(s);
      else {
        const oi = list.findIndex((t) => t.kind === "outro");
        if (oi < 0) list.push(s);
        else list.splice(oi, 0, s);
      }
      return { ...x, stages: list };
    });
  const hasKind = (k: StageKind) => h.stages.some((s) => s.kind === k);
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-medium">校正前提醒 AI</h4>
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-muted-foreground">歌譜段落提醒：每格填節、拍、音的數字即可</p>
        {rows.map(({ stage, label, jumpLabel }) => (
          <StageCard
            key={stage.id}
            stage={stage}
            label={label}
            jumpLabel={jumpLabel}
            onChange={(s) => set("stages", h.stages.map((x) => (x.id === s.id ? s : x)))}
            onRemove={() => set("stages", h.stages.filter((x) => x.id !== stage.id))}
          />
        ))}
        <Select value="" onValueChange={(v) => addStage(v as StageKind)}>
          <SelectTrigger className="h-9 w-full text-sm" aria-label="新增階段">
            <SelectValue placeholder="＋ 新增階段" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="intro" disabled={hasKind("intro")}>前奏</SelectItem>
            <SelectItem value="main">主樂</SelectItem>
            <SelectItem value="inter">間奏</SelectItem>
            <SelectItem value="outro" disabled={hasKind("outro")}>結尾</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-muted-foreground">請 AI 特別留意</p>
        <CheckRow label="高低八度的點位置" hint="點在數字上方是高音，下方是低音" value={h.octave} onChange={(v) => set("octave", v)} />
        <CheckRow label="附點右邊音符的分拍" hint="附點右邊的音要分到正確的拍數，不能被吞掉" value={h.dot} onChange={(v) => set("dot", v)} />
        <CheckRow label="一條與兩條底線的分拍" hint="一條底線半拍、兩條四分之一拍" value={h.beam} onChange={(v) => set("beam", v)} />
        <CheckRow label="小節線左右的音符" hint="小節線兩側的音要放進各自的小節" value={h.bar} onChange={(v) => set("bar", v)} />
      </div>
      <Button onClick={() => void scan.recheck(h)} disabled={!scan.result}>
        <RefreshCw className="size-4" />
        開始校正掃描
      </Button>
    </div>
  );
}

export function ScanReview({ scan, timeNum }: { scan: ScanSession; timeNum: number }) {
  const { result } = scan;
  const problems = useMemo(() => (result ? checkScan(result, timeNum) : []), [result, timeNum]);
  const problemMeasures = Array.from(new Set(problems.map((p) => p.measure)));
  const low: { line: "upper" | "lower"; mi: number; bi: number; n: string }[] = [];
  for (const line of ["upper", "lower"] as const) {
    (result?.[line] ?? []).forEach((m, mi) =>
      m.beats?.forEach((b, bi) => {
        if (b.c < 0.75) low.push({ line, mi, bi, n: b.n });
      }),
    );
  }

  if (scan.busy) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-md border border-border p-2 text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2">
          <Spinner />
          {scan.stage === "fix" ? "校正影像中…" : "AI 分行逐格辨識中，請稍候…"}
          <ElapsedTimer />
          {scan.stage === "read" && scan.progress && <span className="text-xs">{scan.progress}</span>}
        </div>
        {scan.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={scan.image} alt="正在掃描的樂譜照片" className="max-h-64 w-full rounded-md border border-border bg-muted object-contain" />
        )}
      </div>
    );
  }
  if (!scan.image) {
    return scan.err ? (
      <p role="alert" className="text-sm text-destructive">{scan.err}</p>
    ) : (
      <p className="text-xs text-muted-foreground">掃描匯入照片後，「校正掃描」與「錯誤小節檢查」按鈕會顯示在這裡。</p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {scan.err && <p role="alert" className="text-sm text-destructive">{scan.err}</p>}
      <RecheckForm scan={scan} />
      <Button variant="outline" onClick={() => void scan.rescan()}>
        <ScanSearch className="size-4" />
        重新掃描照片（不帶提醒）
      </Button>

      {result && (
        <>
          <div className="flex flex-col gap-1.5">
            <h4 className="flex items-center gap-1.5 text-sm font-medium">
              <ScanSearch className="size-4" aria-hidden="true" />
              系統自動檢查
            </h4>
            {problemMeasures.length === 0 ? (
              <p className="text-sm text-muted-foreground">沒有發現拍數、音符、高低音點或歌詞對位的明顯錯誤。</p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">共 {problemMeasures.length} 個小節可能有誤，可只重新掃描該小節：</p>
                <ul className="flex flex-col gap-1.5">
                  {problemMeasures.slice(0, 60).map((m) => (
                    <li key={m} className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-2 py-1.5">
                      <div className="min-w-0 flex-1 text-xs leading-relaxed">
                        <span className="font-medium">第 {m + 1} 小節</span>
                        {problems
                          .filter((p) => p.measure === m)
                          .map((p) => (
                            <p key={p.line} className="text-muted-foreground">
                              {lineName[p.line]}：{p.reasons.join("；")}
                            </p>
                          ))}
                      </div>
                      <Button size="sm" variant="outline" className="shrink-0" onClick={() => void scan.rescanMeasure(m)}>
                        只重掃此小節
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {low.length > 0 && (
            <div>
              <h4 className="mb-1 text-sm font-medium">低信心處（直接改，改完按下方套用）</h4>
              <ul className="flex flex-col gap-1.5">
                {low.slice(0, 40).map((l) => (
                  <li key={`${l.line}-${l.mi}-${l.bi}`} className="flex items-center gap-2 rounded-md border border-primary/50 bg-primary/10 px-2 py-1">
                    <span className="w-28 shrink-0 text-xs">
                      {l.line === "upper" ? "上" : "下"}音軌 第{l.mi + 1}小節 第{l.bi + 1}拍
                    </span>
                    <Input defaultValue={l.n} className="h-8 font-mono" aria-label="修正辨識結果" onBlur={(e) => scan.editBeat(l.line, l.mi, l.bi, e.target.value)} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["dual", "雙音軌"],
                  ["upper", "上音軌"],
                  ["lower", "下音軌"],
                ] as [ScanTarget, string][]
              ).map(([v, label]) => (
                <Button key={v} size="sm" variant={scan.target === v ? "default" : "outline"} onClick={() => scan.setTarget(v)}>
                  {label}
                </Button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              從第
              <Input type="number" min={1} max={400} value={scan.start} onChange={(e) => scan.setStart(Math.max(1, Number(e.target.value) || 1))} className="h-8 w-20" />
              小節開始放入
            </label>
            <Button variant="secondary" onClick={scan.reapply}>
              套用修正並重新入軌
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
