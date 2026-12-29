"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioWaveform,
  Drum,
  Footprints,
  Guitar,
  Import,
  Layers,
  ListMusic,
  Music2,
  Repeat,
  Settings2,
  Sparkles,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { ToolBoundary } from "@/components/app/tool-boundary";
import { HelpTip } from "@/components/app/help-tip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ANN_SYMBOLS,
  DANCES,
  DANCE_PATTERNS,
  DANCE_SYSTEMS,
  danceRhythmId,
  FIELD_MODES,
  GROOVES,
  INSTRUMENTS,
  MELODY_SYMBOLS,
  PACKS,
  PARTS,
  PERC_GROUPS,
  RHYTHMS,
  SECTIONS,
  TEMPO_PRESETS,
  TIME_SIGS,
} from "@/lib/music/catalog";
import {
  KEYS,
  applyScoreText,
  clone,
  computeRoute,
  autoPlan,
  deleteMeasure,
  duplicateMeasure,
  formatBeat,
  getCell,
  insertMeasure,
  marksList,
  moveMeasure,
  parseTokens,
  routeSummary,
  sectionName,
  setCell,
  setTimeSignature,
} from "@/lib/music/notation";
import {
  addUnderline,
  adjustNoteBars,
  clearMeasureCells,
  extendNote,
  joinLyric,
  removeUnderline,
  shiftCells,
  shortenNote,
  splitLyric,
} from "@/lib/music/edit-ops";
import { SFX_LIST, listRecordings } from "@/lib/music/sfx";
import type { CellKey, Project, Span } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import type { Selection } from "./track-grid";
import { AiPanel, ListenPanel, PastePanel, ScanPanel } from "./import-panels";
import { PlanEditor } from "./plan-editor";
import { SceneAudioPanel } from "./scene-audio";
import type { ScanSession } from "./scan-session";
import { startPlayback, type Playback } from "@/lib/music/audio";
import { clearMeasureAll, readMeasure, setClip, useClip, writeBeat, writeMeasure } from "@/lib/music/clipboard";

export type ToolId = "import" | "notes" | "symbols" | "lyrics" | "inst" | "rhythm" | "dance" | "scene" | "structure" | "key" | "field";

const CATS: { id: ToolId; label: string; icon: typeof Music2 }[] = [
  { id: "import", label: "匯入／AI", icon: Import },
  { id: "notes", label: "音符與節拍", icon: Music2 },
  { id: "symbols", label: "簡譜符號", icon: ListMusic },
  { id: "lyrics", label: "歌詞", icon: Type },
  { id: "inst", label: "樂器別", icon: Guitar },
  { id: "rhythm", label: "節奏器", icon: Drum },
  { id: "dance", label: "舞步節奏", icon: Footprints },
  { id: "scene", label: "情境插音", icon: Sparkles },
  { id: "structure", label: "段落與反覆", icon: Repeat },
  { id: "key", label: "調性拍號速度", icon: Settings2 },
  { id: "field", label: "音場與聲道", icon: AudioWaveform },
];

interface Props {
  project: Project;
  setProject: (fn: (p: Project) => Project) => void;
  selection: Selection | null;
  select: (s: Selection | null) => void;
  importMode: "manual" | "paste" | "scan" | "listen" | "ai";
  openTool: ToolId | null;
  setOpenTool: (t: ToolId | null) => void;
  scan: ScanSession;
  notify: (msg: string) => void;
  onJump: (measure: number) => void;
}

const measureOf = (p: Project, s: Selection | null) => {
  if (!s) return 0;
  return ["measure", "transition", "upperInst", "lowerInst", "rhythm"].includes(s.track) ? s.idx : Math.floor(s.idx / p.timeNum);
};

const MELODY_TRACKS = ["upper", "lower", "resonance"];

function melodyTarget(p: Project, s: Selection | null): Selection {
  if (s && MELODY_TRACKS.includes(s.track)) return s;
  if (s?.track === "annLower" || s?.track === "lowerInst") return { track: "lower", idx: s.idx };
  return { track: "upper", idx: s ? (["measure", "transition", "upperInst", "rhythm"].includes(s.track) ? s.idx * p.timeNum : s.idx) : 0 };
}

function annTarget(p: Project, s: Selection | null): Selection {
  if (s?.track === "annUpper" || s?.track === "annLower") return s;
  if (s?.track === "lower") return { track: "annLower", idx: s.idx };
  if (s?.track === "upper") return { track: "annUpper", idx: s.idx };
  return { track: "annUpper", idx: s ? measureOf(p, s) * p.timeNum : 0 };
}

function instTarget(p: Project, s: Selection | null): Selection {
  const m = measureOf(p, s);
  if (s && ["upperInst", "lowerInst", "transition", "resonance"].includes(s.track)) return s.track === "resonance" ? s : { track: s.track, idx: m };
  if (s?.track === "lower" || s?.track === "annLower") return { track: "lowerInst", idx: m };
  return { track: "upperInst", idx: m };
}

function placeMelody(p: Project, track: string, idx: number, code: string): Project {
  const key = track as CellKey;
  const parts = getCell(p, key, idx).split(/\s+/).filter(Boolean);
  if (/^[0-7]$/.test(code) || code === "-") return setCell(p, key, idx, formatBeat(parseTokens([...parts, code].slice(0, 4).join(" "))));
  if (code === "1-7") return setCell(p, key, idx, formatBeat(parseTokens([...parts, "1"].slice(0, 4).join(" "))));
  if (code === "_") {
    if (!parts.length || parts.length >= 4) return p;
    return setCell(p, key, idx, [...parts, parts[parts.length - 1]].join(" "));
  }
  if (!parts.length) return p;
  const last = parts[parts.length - 1];
  if (last === "-") return p;
  if (code === "#" || code === "b" || code === "n") parts[parts.length - 1] = code + last.replace(/^[#bn]/, "");
  else parts[parts.length - 1] = last + code;
  return setCell(p, key, idx, formatBeat(parseTokens(parts.join(" "))));
}

function toggleAnn(p: Project, track: string, idx: number, code: string): Project {
  const key = track as CellKey;
  const cur = getCell(p, key, idx).split(/\s+/).filter(Boolean);
  const isCh = code.startsWith("ch:");
  const has = cur.some((c) => (isCh ? c.startsWith("ch:") : c === code));
  const next = has ? cur.filter((c) => (isCh ? !c.startsWith("ch:") : c !== code)) : [...cur, code];
  return setCell(p, key, idx, next.join(" "));
}

function placeInstrument(p: Project, t: Selection, id: string): Project {
  if (t.track === "transition") {
    const n = clone(p);
    n.transition[t.idx] = id;
    return n;
  }
  if (t.track === "resonance") {
    const list = Array.from(new Set([...(p.resonance.instruments ?? []), id])).slice(-3);
    return { ...clone(p), resonance: { ...p.resonance, enabled: true, instrument: list[0], instruments: list } };
  }
  const kind = t.track === "lowerInst" ? "lower" : "upper";
  const span = p.spans[kind].find((s) => t.idx >= s.start && t.idx <= s.end);
  const ids = span ? (span.ids.includes(id) ? span.ids : [...span.ids, id].slice(0, 6)) : [id];
  return setSpan(p, kind, span?.start ?? t.idx, span?.end ?? t.idx, ids);
}

function Chip({ active, children, onClick }: { active?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-secondary-foreground hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

function setSpan(p: Project, kind: "upper" | "lower" | "rhythm", start: number, end: number, ids: string[]): Project {
  const next = clone(p);
  const rest = next.spans[kind].filter((s: Span) => s.end < start || s.start > end);
  if (ids.length) rest.push({ start, end, ids });
  next.spans[kind] = rest.sort((a, b) => a.start - b.start);
  next.updatedAt = Date.now();
  return next;
}

function InsertAuto({
  project,
  setProject,
  all,
}: Pick<Props, "project" | "setProject"> & { all: { id: string; name: string; cat: string }[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [cat, setCat] = useState<string>("all");
  const shown = cat === "all" ? all : all.filter((s) => s.cat === cat);
  const cats = Array.from(new Set(all.map((s) => s.cat)));

  const inject = (pool: string[]) => {
    if (!pool.length) return;
    setProject((p) => {
      let next = clone(p);
      const total = p.measures * p.timeNum;
      for (let i = 0; i < total; i++) next = setCell(next, "insert", i, "");
      for (let m = 0; m < p.measures; m++) {
        if (Math.random() < 0.55) {
          const beat = m * p.timeNum + Math.floor(Math.random() * p.timeNum);
          next = setCell(next, "insert", beat, pool[Math.floor(Math.random() * pool.length)]);
        }
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <p className="text-xs text-muted-foreground">自動注入音軌：由 AI 隨機選情境音聲，或自己勾選多種音聲，由 AI 分散放進全曲。</p>
      <Button onClick={() => inject(all.map((s) => s.id))}>AI 隨機注入情境配音</Button>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={cat === "all"} onClick={() => setCat("all")}>全部</Chip>
        {cats.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>
        ))}
      </div>
      <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {shown.map((s) => (
          <Chip key={s.id} active={picked.includes(s.id)} onClick={() => setPicked((l) => (l.includes(s.id) ? l.filter((x) => x !== s.id) : [...l, s.id]))}>
            {s.name}
          </Chip>
        ))}
      </div>
      <Button variant="secondary" disabled={!picked.length} onClick={() => inject(picked)}>
        用已選 {picked.length} 種音聲自動注入
      </Button>
    </div>
  );
}

function ResonanceSettings({ project, setProject }: Pick<Props, "project" | "setProject">) {
  const res = project.resonance ?? { enabled: false, instrument: "auto" };
  const chosen = res.instruments ?? [];
  const update = (patch: Partial<Project["resonance"]>) => setProject((p) => ({ ...clone(p), resonance: { ...p.resonance, ...patch } }));
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
      <h4 className="flex items-center gap-1 text-sm font-medium">低八度共鳴襯托<HelpTip text="在主旋律下面，再疊一層低一個八度的聲音，讓整首聽起來更厚、更飽滿。不喜歡可以隨時關掉。" /></h4>
      <p className="text-xs text-muted-foreground">主旋律下方疊一層低八度的墊底聲，與主樂同調同步，增加共鳴與厚度。</p>
      <label className="flex items-center justify-between text-sm font-medium">
        啟用低八度共鳴
        <Switch checked={res.enabled} onCheckedChange={(v) => update({ enabled: v })} aria-label="啟用低八度共鳴" />
      </label>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={(res.mode ?? "sync") === "sync"} onClick={() => update({ enabled: true, mode: "sync" })}>
          同音同步（低八度）
        </Chip>
        <Chip active={res.mode === "vary"} onClick={() => update({ enabled: true, mode: "vary" })}>
          每節頭尾相同、中間變化
        </Chip>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={chosen.length === 0} onClick={() => update({ enabled: true, instrument: "auto", instruments: [] })}>
          AI 自選樂器
        </Chip>
        <Chip active={chosen.length > 0} onClick={() => update({ enabled: true })}>
          人工選擇（最多 3 種）
        </Chip>
      </div>
      {[0, 1, 2].map((slot) => (
        <Select
          key={slot}
          value={chosen[slot] ?? "auto"}
          onValueChange={(v) => {
            const list = [...chosen];
            list[slot] = v;
            const cleaned = list.filter((x) => x && x !== "auto");
            update({ enabled: true, instrument: cleaned[0] ?? "auto", instruments: cleaned });
          }}
        >
          <SelectTrigger aria-label={`共鳴樂器 ${slot + 1}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">{slot === 0 ? "樂器 1：AI 自動選低沉樂器" : `樂器 ${slot + 1}：不使用`}</SelectItem>
            {INSTRUMENTS.filter((i) => i.voice !== "perc").map((i) => (
              <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  );
}

function ClipBar({
  project,
  setProject,
  beatKey,
  idx,
  m,
}: {
  project: Project;
  setProject: Props["setProject"];
  beatKey?: CellKey;
  idx: number;
  m: number;
}) {
  const clip = useClip();
  const canPasteBeat = !!beatKey && clip?.kind === "beat";
  const canPasteMeasure = clip?.kind === "measure";
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-border p-2">
      {beatKey && (
        <div className="grid grid-cols-3 gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setClip({ kind: "beat", key: beatKey, value: getCell(project, beatKey, idx) })}>
            複製此拍
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setClip({ kind: "beat", key: beatKey, value: getCell(project, beatKey, idx) });
              setProject((p) => writeBeat(p, beatKey, idx, ""));
            }}
          >
            剪下此拍
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!canPasteBeat}
            onClick={() => {
              if (clip?.kind === "beat") setProject((p) => writeBeat(p, beatKey, idx, clip.value));
            }}
          >
            貼上此拍
          </Button>
        </div>
      )}
      <div className="grid grid-cols-3 gap-1.5">
        <Button variant="outline" size="sm" onClick={() => setClip(readMeasure(project, m))}>
          複製整小節
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setClip(readMeasure(project, m));
            setProject((p) => clearMeasureAll(p, m));
          }}
        >
          剪下整小節
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!canPasteMeasure}
          onClick={() => {
            if (clip?.kind === "measure") setProject((p) => writeMeasure(p, m, clip));
          }}
        >
          貼上覆蓋
        </Button>
      </div>
      <Button
        variant="secondary"
        size="sm"
        disabled={!canPasteMeasure}
        onClick={() => {
          if (clip?.kind === "measure") setProject((p) => writeMeasure(insertMeasure(p, m + 1), m + 1, clip));
        }}
      >
        貼上為右側新小節
      </Button>
      <p className="text-xs text-muted-foreground">
        {clip
          ? clip.kind === "beat"
            ? "剪貼簿：一拍"
            : clip.kind === "measure"
              ? "剪貼簿：一整小節（含所有軌）"
              : "剪貼簿：樂器、過門或段落項目"
          : "剪貼簿是空的"}
      </p>
    </div>
  );
}

function ItemBar({
  slot,
  ids,
  len,
  onPaste,
  onClear,
}: {
  slot: string;
  ids: string[];
  len: number;
  onPaste: (ids: string[], len: number) => void;
  onClear: () => void;
}) {
  const clip = useClip();
  const has = ids.length > 0;
  const canPaste = clip?.kind === "item" && clip.slot === slot;
  return (
    <div className="grid grid-cols-4 gap-1.5 rounded-md border border-border p-2">
      <Button variant="outline" size="sm" disabled={!has} onClick={() => setClip({ kind: "item", slot, ids, len })}>複製</Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!has}
        onClick={() => {
          setClip({ kind: "item", slot, ids, len });
          onClear();
        }}
      >
        剪下
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!canPaste}
        onClick={() => {
          if (clip?.kind === "item" && clip.slot === slot) onPaste(clip.ids, clip.len);
        }}
      >
        貼上
      </Button>
      <Button variant="outline" size="sm" disabled={!has} onClick={onClear}>刪除</Button>
    </div>
  );
}

function SelectedCellEditor({ project, setProject, selection, select }: Pick<Props, "project" | "setProject" | "selection"> & { select?: Props["select"] }) {
  const [spanLen, setSpanLen] = useState(1);
  if (!selection) {
    return <p className="text-sm text-muted-foreground">點選十二軌中的任一格，即可在此編輯。</p>;
  }
  const { track, idx } = selection;
  const m = measureOf(project, selection);
  const title = `${track === "measure" ? "第 " + (idx + 1) + " 小節" : "第 " + (m + 1) + " 小節"}`;

  if (track === "upper" || track === "lower" || track === "resonance") {
    const cur = getCell(project, track, idx);
    const toks = parseTokens(cur);
    const write = (v: string) => setProject((p) => setCell(p, track, idx, v));
    const append = (t: string) => {
      const parts = (cur.trim() ? cur.trim().split(/\s+/) : []).map((s) => s.replace(/\*\d+$/, ""));
      if (parts.length >= 4) return;
      write(formatBeat(parseTokens([...parts, t].join(" "))));
    };
    const noteMode = selection.scope === "note";
    const sel = toks.length ? Math.min(noteMode ? (selection.note ?? 0) : toks.length - 1, toks.length - 1) : -1;
    type TokItem = ReturnType<typeof parseTokens>[number];
    const editNote = (fn: (t: TokItem) => TokItem, clearRatio = false) => {
      if (sel < 0 || toks[sel].kind === "hold") return;
      write(formatBeat(toks.map((t, i) => (i === sel ? fn({ ...t }) : clearRatio ? { ...t, w: undefined } : t))));
    };
    const replaceNote = (d: string) => {
      const hold: TokItem = { kind: "hold", degree: 0, acc: "", oct: 0, dot: false };
      write(
        formatBeat(
          toks.map((t, i): TokItem => {
            if (i !== sel) return t;
            if (d === "-") return hold;
            return { ...t, kind: d === "0" ? "rest" : "note", degree: Number(d), acc: d === "0" ? "" : t.acc, oct: d === "0" ? 0 : t.oct };
          }),
        ),
      );
    };
    const removeNote = () => {
      if (sel < 0) return;
      write(formatBeat(toks.filter((_, i) => i !== sel).map((t) => ({ ...t, w: undefined }))));
    };
    const pickNote = (i: number) => select?.({ track, idx, scope: "note", note: i });
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            {title} 第 {(idx % project.timeNum) + 1} 拍{noteMode && sel >= 0 ? ` 第 ${sel + 1} 音` : ""}
          </span>
          <span className="font-mono text-sm text-primary">[ {toks.length ? formatBeat(toks) : "空"} ]</span>
        </div>
        {toks.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">選擇要改的音（下面的按鈕只改這個音）</span>
            <div className="flex flex-wrap gap-1.5">
              {toks.map((t, i) => (
                <Chip key={i} active={i === sel} onClick={() => pickNote(i)}>
                  <span className="font-mono">{formatBeat([t])}</span>
                </Chip>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-5 gap-1.5">
          {["1", "2", "3", "4", "5", "6", "7", "0", "-"].map((d) => (
            <Button key={d} variant="secondary" className="h-11 font-mono text-lg" onClick={() => (noteMode && sel >= 0 ? replaceNote(d) : append(d))}>
              {d === "-" ? "—" : d}
            </Button>
          ))}
          <Button variant="outline" className="h-11" onClick={() => write("")}>清除</Button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <Button variant="outline" onClick={() => editNote((t) => ({ ...t, oct: Math.min(2, t.oct + 1) }))}>高八度</Button>
          <Button variant="outline" onClick={() => editNote((t) => ({ ...t, oct: Math.max(-2, t.oct - 1) }))}>低八度</Button>
          <Button variant="outline" onClick={() => editNote((t) => ({ ...t, oct: 0 }))}>中音</Button>
          <Button variant="outline" onClick={() => editNote((t) => ({ ...t, dot: !t.dot }), true)}>附點</Button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <Button variant="outline" onClick={() => editNote((t) => (t.kind === "rest" ? t : { ...t, acc: t.acc === "#" ? "" : "#" }))}>♯</Button>
          <Button variant="outline" onClick={() => editNote((t) => (t.kind === "rest" ? t : { ...t, acc: t.acc === "b" ? "" : "b" }))}>♭</Button>
          <Button variant="outline" onClick={() => editNote((t) => (t.kind === "rest" ? t : { ...t, acc: t.acc === "n" ? "" : "n" }))}>♮</Button>
          <Button variant="outline" disabled={sel < 0} onClick={removeNote}>刪除此音</Button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([["upper", "上音軌"], ["lower", "下音軌"], ["resonance", "配音軌"]] as const).map(([k, label]) => (
            <Button key={k} size="sm" variant={track === k ? "default" : "outline"} onClick={() => select?.({ track: k, idx })}>{label}</Button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setProject((p) => (noteMode && sel >= 0 ? adjustNoteBars(p, track, idx, sel, 1) : addUnderline(p, track, idx)))}
          >
            {noteMode && sel >= 0 ? "此音加一槓" : "加一槓"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setProject((p) => (noteMode && sel >= 0 ? adjustNoteBars(p, track, idx, sel, -1) : removeUnderline(p, track, idx)))}
          >
            {noteMode && sel >= 0 ? "此音減一槓" : "減一槓"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => append("-")}>延音</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => extendNote(p, track, idx))}>加一拍</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => shortenNote(p, track, idx))}>減一拍</Button>
          <Button variant="outline" size="sm" onClick={() => write("")}>清空此拍</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => clearMeasureCells(p, track, m))}>清空此小節</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => insertMeasure(p, m))}>往左增一小節</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => insertMeasure(p, m + 1))}>往右增一小節</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => deleteMeasure(p, m))}>刪除此小節</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => shiftCells(p, track, idx, -1))}>向左減一音</Button>
          <Button variant="outline" size="sm" onClick={() => setProject((p) => shiftCells(p, track, idx, 1))}>向右加一音</Button>
          <Button variant="outline" size="sm" disabled={idx <= 0} onClick={() => select?.({ track, idx: idx - 1 })}>上一拍</Button>
          <Button variant="outline" size="sm" disabled={idx + 1 >= project.measures * project.timeNum} onClick={() => select?.({ track, idx: idx + 1 })}>下一拍</Button>
        </div>
        <ClipBar project={project} setProject={setProject} beatKey={track} idx={idx} m={m} />
        <Input value={cur} onChange={(e) => write(e.target.value)} className="font-mono" aria-label="直接輸入此拍內容" placeholder="例如 2 3 或 5'" />
        <p className="text-xs text-muted-foreground">一拍最多四個音：1 音 [ 2 ]、2 音 [ 2 3 ]、3 音 [ 2 3 4 ]、4 音 [ 2 3 4 5 ]。</p>
        {track === "resonance" && <ResonanceSettings project={project} setProject={setProject} />}
      </div>
    );
  }

  if (track === "annUpper" || track === "annLower") {
    const cur = getCell(project, track as CellKey, idx).split(/\s+/).filter(Boolean);
    const toggle = (code: string) => {
      const base = code.startsWith("ch:") ? "ch:" : code;
      const has = cur.some((c) => (base === "ch:" ? c.startsWith("ch:") : c === code));
      const next = has ? cur.filter((c) => (base === "ch:" ? !c.startsWith("ch:") : c !== code)) : [...cur, code];
      setProject((p) => setCell(p, track as CellKey, idx, next.join(" ")));
    };
    return (
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{title} 註記（{track === "annUpper" ? "上" : "下"}音軌）</span>
        <ClipBar project={project} setProject={setProject} beatKey={track as CellKey} idx={idx} m={m} />
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, track as CellKey, idx, 1))}>插入空拍</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, track as CellKey, idx, -1))}>刪除並左移</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => setCell(p, track as CellKey, idx, ""))}>清空此拍</Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ANN_SYMBOLS.map((s) => (
            <Chip key={s.code} active={cur.some((c) => (s.code === "ch:C" ? c.startsWith("ch:") : c === s.code))} onClick={() => toggle(s.code)}>
              <span className="mr-1">{s.glyph}</span>
              {s.name}
            </Chip>
          ))}
        </div>
        {cur.find((c) => c.startsWith("ch:")) && (
          <Input
            value={cur.find((c) => c.startsWith("ch:"))!.slice(3)}
            onChange={(e) =>
              setProject((p) =>
                setCell(p, track as CellKey, idx, [...cur.filter((c) => !c.startsWith("ch:")), `ch:${e.target.value.replace(/\s/g, "")}`].join(" ")),
              )
            }
            aria-label="和弦名稱"
            placeholder="和弦，如 Am"
            className="h-9 w-32"
          />
        )}
      </div>
    );
  }

  if (track === "insert") {
    const cur = getCell(project, "insert", idx);
    const all = [...SFX_LIST.map((s) => ({ id: s.id, name: s.name, cat: s.cat })), ...listRecordings()];
    return (
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">{title} 插音<HelpTip text="在這一個音軌的某幾小節，換成另一種樂器演奏，讓同一首歌有不同的音色變化。" /></span>
        <ClipBar project={project} setProject={setProject} beatKey="insert" idx={idx} m={m} />
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "insert", idx, 1))}>插入空拍</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "insert", idx, -1))}>刪除並左移</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => setCell(p, "insert", idx, ""))}>清空此拍</Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={!cur} onClick={() => setProject((p) => setCell(p, "insert", idx, ""))}>無</Chip>
          {all.map((s) => (
            <Chip key={s.id} active={cur === s.id} onClick={() => setProject((p) => setCell(p, "insert", idx, s.id))}>
              {s.name}
              <span className="ml-1 text-[10px] opacity-60">{s.cat}</span>
            </Chip>
          ))}
        </div>
        <InsertAuto project={project} setProject={setProject} all={all} />
      </div>
    );
  }

  if (track === "lyrics") {
    return (
      <div className="flex flex-col gap-2">
        <LyricsEditor project={project} setProject={setProject} idx={idx} select={select} />
        <ClipBar project={project} setProject={setProject} beatKey="lyrics" idx={idx} m={m} />
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "lyrics", idx, 1))}>插入空拍</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "lyrics", idx, -1))}>刪除並左移</Button>
          <Button size="sm" variant="outline" onClick={() => setProject((p) => setCell(p, "lyrics", idx, ""))}>清空此拍</Button>
        </div>
      </div>
    );
  }

  if (track === "transition") {
    const cur = project.transition[idx] ?? "";
    return (
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">第 {idx + 1} 小節 過門配音樂器<HelpTip text="過門是兩段旋律之間的短短連接，通常在小節結尾。這裡可以挑一種樂器，專門演奏這一小節的過門。" /></span>
        <ItemBar
          slot="transition"
          ids={cur ? [cur] : []}
          len={1}
          onPaste={(ids) => setProject((p) => { const n = clone(p); if (ids[0]) n.transition[idx] = ids[0]; return n; })}
          onClear={() => setProject((p) => { const n = clone(p); delete n.transition[idx]; return n; })}
        />
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          <Chip active={!cur} onClick={() => setProject((p) => { const n = clone(p); delete n.transition[idx]; return n; })}>無</Chip>
          {INSTRUMENTS.filter((i) => i.voice !== "perc").map((i) => (
            <Chip key={i.id} active={cur === i.id} onClick={() => setProject((p) => { const n = clone(p); n.transition[idx] = i.id; return n; })}>
              {i.name}
            </Chip>
          ))}
        </div>
      </div>
    );
  }

  if (track === "upperInst" || track === "lowerInst" || track === "rhythm") {
    const kind = track === "upperInst" ? "upper" : track === "lowerInst" ? "lower" : "rhythm";
    const span = project.spans[kind].find((s) => idx >= s.start && idx <= s.end);
    const ids = span?.ids ?? [];
    const start = span?.start ?? idx;
    const end = span ? span.end : Math.min(project.measures - 1, idx + spanLen - 1);
    const apply = (nextIds: string[], e = end) => setProject((p) => setSpan(p, kind, start, e, nextIds));
    const toggle = (id: string) => apply(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, 6));
    const pool = kind === "rhythm" ? null : INSTRUMENTS.filter(PACKS.find((pk) => pk.id === project.pack)?.filter ?? (() => true));
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">
            {kind === "rhythm" ? "節奏器" : kind === "upper" ? "上音軌" : "下音軌"}　第 {start + 1}–{end + 1} 小節
          </span>
          {span && (
            <Button size="sm" variant="ghost" onClick={() => apply([])}>清除此段</Button>
          )}
        </div>
        <ItemBar
          slot={`span-${kind}`}
          ids={ids}
          len={span ? span.end - span.start + 1 : 1}
          onPaste={(pasteIds, len) => setProject((p) => setSpan(p, kind, idx, Math.min(p.measures - 1, idx + len - 1), pasteIds))}
          onClear={() => apply([])}
        />
        <label className="flex items-center gap-2 text-sm">
          跨越置中（合併小節數）
          <Input
            type="number"
            min={1}
            max={project.measures - start}
            value={end - start + 1}
            onChange={(e) => {
              const len = Math.max(1, Math.min(project.measures - start, Number(e.target.value) || 1));
              setSpanLen(len);
              if (span) apply(ids, start + len - 1);
            }}
            className="h-8 w-20"
          />
        </label>
        <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
          {kind === "rhythm"
            ? RHYTHMS.map((r) => (
                <Chip key={r.id} active={ids.includes(r.id)} onClick={() => toggle(r.id)}>
                  {r.name}
                </Chip>
              ))
            : pool!.map((i) => (
                <Chip key={i.id} active={ids.includes(i.id)} onClick={() => toggle(i.id)}>
                  {i.name}
                </Chip>
              ))}
        </div>
      </div>
    );
  }

  const sec = project.sections[idx];
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">第 {idx + 1} 小節　{sec ? sectionName(sec) : "未標段落"}</span>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={!sec} onClick={() => setProject((p) => { const n = clone(p); delete n.sections[idx]; return n; })}>無</Chip>
        {SECTIONS.map((s) => (
          <Chip key={s.id} active={sec === s.id} onClick={() => setProject((p) => { const n = clone(p); n.sections[idx] = s.id; return n; })}>
            {s.name}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button size="sm" onClick={() => setProject((p) => insertMeasure(p, idx))}>往左增一小節</Button>
        <Button size="sm" onClick={() => setProject((p) => insertMeasure(p, idx + 1))}>往右增一小節</Button>
      </div>
      <ItemBar
        slot="section"
        ids={sec ? [sec] : []}
        len={1}
        onPaste={(ids) => setProject((p) => { const n = clone(p); if (ids[0]) n.sections[idx] = ids[0]; return n; })}
        onClear={() => setProject((p) => { const n = clone(p); delete n.sections[idx]; return n; })}
      />
      <Button size="sm" variant="secondary" onClick={() => setProject((p) => insertMeasure(p, p.measures))}>在最後增一小節</Button>
      <ClipBar project={project} setProject={setProject} idx={idx} m={idx} />
      <div className="grid grid-cols-3 gap-1.5">
        <Button size="sm" variant="outline" onClick={() => setProject((p) => duplicateMeasure(p, idx))}>複製成下一小節</Button>
        <Button size="sm" variant="outline" onClick={() => setProject((p) => moveMeasure(p, idx, -1))}>前移</Button>
        <Button size="sm" variant="outline" onClick={() => setProject((p) => moveMeasure(p, idx, 1))}>後移</Button>
      </div>
      <Button size="sm" variant="destructive" onClick={() => setProject((p) => deleteMeasure(p, idx))}>刪除此小節</Button>
    </div>
  );
}

export function SelectedCellBar(props: Pick<Props, "project" | "setProject" | "selection">) {
  return (
    <section aria-label="目前選取" className="min-h-[28rem] rounded-lg border border-primary/40 bg-card p-3">
      <ToolBoundary key={props.selection?.track ?? "none"} onClose={() => {}}>
        <SelectedCellEditor {...props} />
      </ToolBoundary>
    </section>
  );
}

export function Toolbar(props: Props) {
  const { project, setProject, selection, select, openTool, setOpenTool, importMode, notify, onJump } = props;
  const [lyricText, setLyricText] = useState("");
  const [scoreText, setScoreText] = useState("");
  const [scoreTarget, setScoreTarget] = useState<"upper" | "lower">("lower");
  const active = CATS.find((c) => c.id === openTool);
  const route = computeRoute(project);
  const marks = marksList(project);
  const del = (p: Project) => clone(p);

  return (
    <>
      <nav aria-label="輔助編輯工具列" className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {CATS.map((c) => (
          <Button
            key={c.id}
            variant="secondary"
            className={cn("h-auto flex-col gap-1 py-2.5 text-xs", importMode !== "manual" && c.id === "import" && "ring-1 ring-primary")}
            onClick={() => setOpenTool(c.id)}
          >
            <c.icon className="size-5 text-primary" aria-hidden="true" />
            {c.label}
          </Button>
        ))}
      </nav>

      <FloatingPanel open={!!openTool} title={active?.label ?? ""} onClose={() => setOpenTool(null)}>
          <ToolBoundary key={openTool ?? "none"} onClose={() => setOpenTool(null)}>
          <div className="flex flex-col gap-4 px-4 pb-8">
            {openTool === "import" && <ImportTabs {...props} />}
            {openTool === "dance" && <DancePanel project={project} setProject={setProject} notify={notify} />}
            {openTool === "scene" && <SceneAudioPanel project={project} setProject={setProject} notify={notify} />}

            {openTool === "notes" && (
              <>
                <SelectedCellEditor project={project} setProject={setProject} selection={selection} select={select} />
                <div className="flex flex-col gap-2 border-t border-border pt-3">
                  <h4 className="text-sm font-medium">批次輸入（小節以 | 分隔）</h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button variant={scoreTarget === "upper" ? "default" : "outline"} onClick={() => setScoreTarget("upper")}>上音軌</Button>
                    <Button variant={scoreTarget === "lower" ? "default" : "outline"} onClick={() => setScoreTarget("lower")}>下音軌</Button>
                  </div>
                  <Textarea value={scoreText} onChange={(e) => setScoreText(e.target.value)} rows={3} className="font-mono" placeholder="1 2 3 4 | 5 - 5 6" aria-label="批次簡譜" />
                  <Button
                    disabled={!scoreText.trim()}
                    onClick={() => {
                      setProject((p) => applyScoreText(p, scoreText, scoreTarget, measureOf(p, selection)));
                      notify("已從選取的小節開始填入");
                    }}
                  >
                    從選取小節開始填入
                  </Button>
                </div>
              </>
            )}

            {openTool === "symbols" && (
              <>
                <SelectedCellEditor project={project} setProject={setProject} selection={selection?.track.startsWith("ann") ? selection : null} select={select} />
                <p className="text-xs text-muted-foreground">先點選十二軌的任一格，再點按下方符號，會直接貼入對應軌道（音符進上／下／配音軌，註記進註記軌）。</p>
                <SymbolTable
                  title="音高與節奏"
                  rows={MELODY_SYMBOLS}
                  onPick={(code) => {
                    const t = melodyTarget(project, selection);
                    setProject((p) => placeMelody(p, t.track, t.idx, code));
                    select(t);
                  }}
                />
                <SymbolTable
                  title="連線、技巧與反覆結構"
                  rows={ANN_SYMBOLS}
                  onPick={(code) => {
                    const t = annTarget(project, selection);
                    setProject((p) => toggleAnn(p, t.track, t.idx, code));
                    select(t);
                  }}
                />
              </>
            )}

            {openTool === "lyrics" && (
              <div className="flex flex-col gap-2">
                <LyricsEditor project={project} setProject={setProject} idx={selection?.track === "lyrics" ? selection.idx : 0} select={select} />
                <p className="border-t border-border pt-2 text-sm text-muted-foreground">小節以 | 分隔，拍位以空白分隔，沒有字的拍位寫 _。將從選取的小節開始填入歌詞軌。</p>
                <Textarea value={lyricText} onChange={(e) => setLyricText(e.target.value)} rows={5} aria-label="歌詞文字" placeholder="你 好 _ 嗎 | 我 很 好 _" />
                <Button
                  disabled={!lyricText.trim()}
                  onClick={() => {
                    setProject((p) => applyScoreText(p, lyricText, "lyrics", measureOf(p, selection)));
                    notify("歌詞已填入歌詞軌");
                  }}
                >
                  填入歌詞軌
                </Button>
                <Button variant="outline" onClick={() => setProject((p) => { const n = clone(p); n.cells.lyrics = {}; return n; })}>清空歌詞軌</Button>
              </div>
            )}

            {openTool === "inst" && (
              <>
                <div className="flex flex-col gap-1.5">
                  <p className="text-sm font-medium">本首樂曲選擇：樂器種類</p>
                  <Select value={project.pack} onValueChange={(v) => setProject((p) => ({ ...clone(p), pack: v }))}>
                    <SelectTrigger aria-label="樂器種類"><SelectValue placeholder="選擇樂器種類" /></SelectTrigger>
                    <SelectContent>
                      {PACKS.map((pk) => (
                        <SelectItem key={pk.id} value={pk.id}>{pk.id === "mix" ? "中西樂器" : pk.id === "perc" ? "打擊樂器" : pk.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <StageInstruments project={project} setProject={setProject} />
                <ResonanceSettings project={project} setProject={setProject} />
                <p className="text-xs text-muted-foreground">選取第 7、10 軌任一格，即可為該段落加入多個樂器，並用「跨越置中」合併多個小節。</p>
                <SelectedCellEditor project={project} setProject={setProject} selection={selection && ["upperInst", "lowerInst", "transition", "resonance"].includes(selection.track) ? selection : null} select={select} />
                <InstrumentCatalog
                  pack={project.pack}
                  onPick={(id) => {
                    const t = instTarget(project, selection);
                    setProject((p) => placeInstrument(p, t, id));
                    select(t);
                    notify(`已加入「${INSTRUMENTS.find((i) => i.id === id)?.name ?? id}」`);
                  }}
                />
              </>
            )}

            {openTool === "rhythm" && (
              <>
                <SelectedCellEditor project={project} setProject={setProject} selection={selection?.track === "rhythm" ? selection : null} />
                <p className="text-xs text-muted-foreground">選取第 11 軌任一格後，點選下方節奏器即可套用，可多個疊加。</p>
                {(["west", "cn"] as const).map((g) => (
                  <div key={g}>
                    <h4 className="mb-1 text-sm font-medium">{g === "west" ? "西洋節奏器" : "中國節奏核心（板鼓與武場）"}</h4>
                    {Array.from(new Set(RHYTHMS.filter((r) => r.group === g).map((r) => r.sub))).map((sub) => (
                      <div key={sub} className="mb-2">
                        <p className="mb-1 text-xs text-muted-foreground">{sub}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {RHYTHMS.filter((r) => r.group === g && r.sub === sub).map((r) => {
                            const m = measureOf(project, selection);
                            const span = project.spans.rhythm.find((s) => m >= s.start && m <= s.end);
                            return (
                              <Chip
                                key={r.id}
                                active={!!span?.ids.includes(r.id)}
                                onClick={() => {
                                  const start = span?.start ?? m;
                                  const end = span?.end ?? m;
                                  const ids = span ? (span.ids.includes(r.id) ? span.ids.filter((x) => x !== r.id) : [...span.ids, r.id]) : [r.id];
                                  setProject((p) => setSpan(p, "rhythm", start, end, ids));
                                }}
                              >
                                {r.name}
                              </Chip>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}

            {openTool === "structure" && (
              <>
                <PlanEditor project={project} setProject={setProject} />
                {!project.plan?.length && (
                  <div>
                    <h4 className="mb-1 text-sm font-medium">演奏路線預覽</h4>
                    <p className="mb-2 text-xs text-muted-foreground">
                      沒有編排時，播放會依樂譜上的反覆、房號與次數記號演奏，順序如下。
                    </p>
                    <ol className="flex flex-wrap items-center gap-1 text-sm">
                      {routeSummary(project, route).map((s, i, arr) => (
                        <li key={i} className="flex items-center gap-1">
                          <span className="rounded-md bg-secondary px-2 py-0.5">{s}</span>
                          {i < arr.length - 1 && <span aria-hidden="true" className="text-primary">→</span>}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                <div>
                  <h4 className="mb-1 text-sm font-medium">記號清單</h4>
                  {marks.length === 0 ? (
                    <p className="text-sm text-muted-foreground">尚無反覆或跳轉記號。</p>
                  ) : (
                    <ul className="flex flex-wrap gap-1.5">
                      {marks.map((mk, i) => (
                        <li key={i}>
                          <Chip onClick={() => { onJump(mk.measure); setOpenTool(null); }}>
                            第 {mk.measure + 1} 小節　{mk.label}
                          </Chip>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <SelectedCellEditor project={project} setProject={setProject} selection={selection ?? { track: "measure", idx: 0 }} />
              </>
            )}

            {openTool === "key" && (
              <>
                <div>
                  <h4 className="mb-1 flex items-center gap-1 text-sm font-medium">主調　1 = {project.key}{project.semitone > 0 ? "♯" : project.semitone < 0 ? "♭" : ""}<HelpTip text="主調決定簡譜裡的「1」是哪一個音。換主調，整首歌會整體升高或降低，旋律不變。覺得歌太高唱不上去，就選低一點的主調。" /></h4>
                  <div className="flex flex-wrap gap-1.5">
                    {KEYS.map((k) => (
                      <Chip key={k} active={project.key === k} onClick={() => setProject((p) => ({ ...clone(p), key: k }))}>{k}</Chip>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setProject((p) => ({ ...clone(p), semitone: Math.max(-6, p.semitone - 1) }))}>降半音 ♭</Button>
                    <span className="w-10 text-center font-mono">{project.semitone > 0 ? `+${project.semitone}` : project.semitone}</span>
                    <Button size="sm" variant="outline" onClick={() => setProject((p) => ({ ...clone(p), semitone: Math.min(6, p.semitone + 1) }))}>升半音 ♯</Button>
                  </div>
                </div>
                <div>
                  <h4 className="mb-1 text-sm font-medium">拍號</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {TIME_SIGS.map(([n, d]) => (
                      <Chip key={`${n}/${d}`} active={project.timeNum === n && project.timeDen === d} onClick={() => setProject((p) => setTimeSignature(p, n, d))}>
                        {n}/{d}
                      </Chip>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">變更拍號時，格線與既有音符會自動重新對齊。</p>
                </div>
                <div>
                  <h4 className="mb-1 text-sm font-medium">速度　{project.bpm} BPM</h4>
                  <Slider min={40} max={220} step={1} value={[project.bpm]} onValueChange={([v]) => setProject((p) => ({ ...clone(p), bpm: v }))} aria-label="速度" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {TEMPO_PRESETS.map((t) => (
                      <Chip key={t.name} active={project.bpm === t.bpm} onClick={() => setProject((p) => ({ ...clone(p), bpm: t.bpm }))}>
                        {t.name} {t.range}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="mb-1 text-sm font-medium">律動感</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {GROOVES.map((g) => (
                      <Chip key={g.id} active={project.groove === g.id} onClick={() => setProject((p) => ({ ...clone(p), groove: g.id }))}>{g.name}</Chip>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{GROOVES.find((g) => g.id === project.groove)?.desc}</p>
                </div>
                <div>
                  <h4 className="mb-1 text-sm font-medium">舞步節奏</h4>
                  {DANCE_SYSTEMS.map((sys) => (
                    <div key={sys.id} className="mb-2">
                      <p className="mb-1 text-xs text-muted-foreground">{sys.name}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {DANCES.filter((d) => d.system === sys.id).map((d) => (
                          <Chip
                            key={d.id}
                            active={project.dance === d.id}
                            onClick={() =>
                              setProject((p) => {
                                let n = setTimeSignature(p, d.num, d.den);
                                n = { ...clone(n), dance: d.id, bpm: d.bpm, groove: d.groove };
                                n.spans.rhythm = [{ start: 0, end: Math.max(0, n.measures - 1), ids: [danceRhythmId(d.id)] }];
                                return n;
                              })
                            }
                          >
                            {d.id}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  ))}
                  {project.dance && (
                    <p className="rounded-md bg-secondary p-2 text-xs">
                      {(() => {
                        const d = DANCES.find((x) => x.id === project.dance);
                        return d ? `${d.id}：${d.num}/${d.den} 拍，口訣 ${d.count}，速度 ${d.range}。${d.feel}` : "";
                      })()}
                    </p>
                  )}
                </div>
              </>
            )}

            {openTool === "field" && (
              <>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-1">模式</th>
                      <th>聲道</th>
                      <th>說明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FIELD_MODES.map((f) => (
                      <tr
                        key={f.id}
                        tabIndex={0}
                        onClick={() => setProject((p) => ({ ...clone(p), field: { ...p.field, mode: f.id } }))}
                        onKeyDown={(e) => e.key === "Enter" && setProject((p) => ({ ...clone(p), field: { ...p.field, mode: f.id } }))}
                        className={cn("cursor-pointer border-b border-border", project.field.mode === f.id && "bg-primary/15 text-primary")}
                      >
                        <td className="py-2 pr-2 font-medium">{f.name}</td>
                        <td className="pr-2 font-mono text-xs">{f.channels}</td>
                        <td className="text-xs">{f.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex flex-col gap-3">
                  <h4 className="text-sm font-medium">各聲部位置（左 ← → 右）</h4>
                  {PARTS.map((pt) => (
                    <label key={pt.id} className="flex items-center gap-3 text-sm">
                      <span className="w-16 shrink-0">{pt.name}</span>
                      <Slider
                        min={-1}
                        max={1}
                        step={0.05}
                        value={[project.field.pan[pt.id] ?? 0]}
                        onValueChange={([v]) => setProject((p) => { const n = del(p); n.field.pan[pt.id] = v; return n; })}
                        aria-label={`${pt.name}位置`}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
          </ToolBoundary>
      </FloatingPanel>
    </>
  );
}

function FloatingPanel({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  if (!open) return null;

  function startResize(e: React.PointerEvent<HTMLDivElement>) {
    const el = panelRef.current;
    if (!el) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    if (top === null) setTop(rect.top);
    const startY = e.clientY;
    const startH = rect.height;
    const move = (ev: PointerEvent) => {
      const next = startH + (ev.clientY - startY);
      setHeight(Math.max(96, Math.min(window.innerHeight - 16, next)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function clampTop(v: number) {
    const h = panelRef.current?.offsetHeight ?? 200;
    return Math.max(8, Math.min(window.innerHeight - Math.min(h, 120), v));
  }

  function startDrag(e: React.PointerEvent<HTMLDivElement>) {
    const el = panelRef.current;
    if (!el) return;
    e.preventDefault();
    const offset = e.clientY - el.getBoundingClientRect().top;
    e.currentTarget.setPointerCapture(e.pointerId);
    setTop(clampTop(el.getBoundingClientRect().top));
    const move = (ev: PointerEvent) => setTop(clampTop(ev.clientY - offset));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={title}
      style={{
        ...(top === null ? { bottom: 8 } : { top }),
        ...(height === null ? { maxHeight: "55dvh" } : { height, maxHeight: "calc(100dvh - 16px)" }),
      }}
      className="fixed left-1/2 z-50 flex w-[calc(100vw-16px)] max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl"
    >
      <div
        onPointerDown={startDrag}
        className="flex shrink-0 cursor-grab touch-none select-none items-center justify-between gap-2 border-b border-border bg-secondary px-3 py-2 active:cursor-grabbing"
      >
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span className="h-1 w-10 rounded-full bg-muted-foreground/60" aria-hidden="true" />
          <h3 className="truncate text-sm font-semibold">{title}</h3>
        </div>
        <span className="sr-only">按住標題列可上下拖動面板</span>
        <Button
          size="sm"
          variant="outline"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
        >
          關閉
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-3">{children}</div>
      <div
        onPointerDown={startResize}
        role="separator"
        aria-orientation="horizontal"
        aria-label="按住往下拖拉高面板，往上拖縮短面板"
        className="flex h-6 shrink-0 cursor-ns-resize touch-none select-none items-center justify-center border-t border-border bg-secondary"
      >
        <span className="h-1 w-12 rounded-full bg-muted-foreground/60" aria-hidden="true" />
      </div>
    </div>
  );
}

function ImportTabs(props: Props) {
  const [tab, setTab] = useState<"paste" | "scan" | "listen" | "ai">(
    props.importMode === "scan" ? "scan" : props.importMode === "listen" ? "listen" : props.importMode === "ai" ? "ai" : "paste",
  );
  const common = {
    project: props.project,
    onChange: (p: Project) => props.setProject(() => p),
    onDone: (m: string) => {
      props.notify(m);
      props.setOpenTool(null);
    },
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ["paste", "貼上曲譜"],
            ["scan", "掃描匯入"],
            ["listen", "聽曲匯入"],
            ["ai", "AI 助理"],
          ] as const
        ).map(([id, label]) => (
          <Button key={id} variant={tab === id ? "default" : "outline"} onClick={() => setTab(id)}>
            {label}
          </Button>
        ))}
      </div>
      {tab === "paste" && <PastePanel {...common} scan={props.scan} />}
      {tab === "scan" && <ScanPanel scan={props.scan} onDone={() => { props.notify("AI 已完成整張掃描並自動分軌入軌，請看照片預覽下方的檢查結果"); props.setOpenTool(null); }} />}
      {tab === "listen" && <ListenPanel />}
      {tab === "ai" && <AiPanel {...common} />}
    </div>
  );
}

const PERC_LABEL: Record<string, string> = {
  kick: "大鼓", snare: "小鼓", hat: "踩鑔", shaker: "沙鈴", cowbell: "牛鈴", bongo: "邦哥鼓", woodhi: "木魚",
  wood: "木塊", tom: "通鼓", tabla: "塔布拉", cymbal: "銅鈸", chime: "三角鐵", tick: "節拍", gong: "大鑼",
};

function DancePanel({ project, setProject, notify }: Pick<Props, "project" | "setProject" | "notify">) {
  const [playing, setPlaying] = useState("");
  const pb = useRef<Playback | null>(null);
  useEffect(() => () => pb.current?.stop(), []);

  function stop() {
    pb.current?.stop();
    pb.current = null;
    setPlaying("");
  }

  function preview(d: (typeof DANCES)[number]) {
    stop();
    const tmp: Project = {
      ...clone(project),
      cells: {},
      transition: {},
      sections: {},
      measures: 4,
      timeNum: d.num,
      timeDen: d.den,
      bpm: d.bpm,
      groove: d.groove,
      resonance: { enabled: false, instrument: "auto" },
      spans: { upper: [], lower: [], rhythm: [{ start: 0, end: 3, ids: [danceRhythmId(d.id)] }] },
    };
    const p = startPlayback(tmp, { route: [0, 1, 2, 3] });
    pb.current = p;
    setPlaying(d.id);
    void p.done.then(() => {
      if (pb.current === p) {
        pb.current = null;
        setPlaying("");
      }
    });
  }

  function apply(d: (typeof DANCES)[number]) {
    stop();
    setProject((p) => {
      let n = setTimeSignature(p, d.num, d.den);
      n = { ...clone(n), dance: d.id, bpm: d.bpm, groove: d.groove };
      n.spans.rhythm = [{ start: 0, end: Math.max(0, n.measures - 1), ids: [danceRhythmId(d.id)] }];
      return n;
    });
    notify(`已套用 ${d.id}：${d.num}/${d.den} 拍、${d.bpm} BPM，並帶入多層節奏器，可到第 11 軌再編輯`);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        每個舞步都已事先建好完整的多層節奏器組合。套用後會自動帶入拍號、速度、律動與整首的節奏器軌，之後仍可在「節奏器」再編輯。
      </p>
      {project.dance && (
        <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm">目前舞步：{project.dance}</p>
      )}
      {DANCE_SYSTEMS.map((sys) => (
        <section key={sys.id} className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-primary">{sys.name}</h4>
          {DANCES.filter((d) => d.system === sys.id).map((d) => {
            const layers = DANCE_PATTERNS[d.id] ?? [];
            return (
              <article key={d.id} className={cn("rounded-lg border bg-card p-3", project.dance === d.id ? "border-primary" : "border-border")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="font-medium">{d.id}</h5>
                    <p className="text-xs text-muted-foreground">
                      {d.num}/{d.den} 拍　口訣 {d.count}　速度 {d.range}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => (playing === d.id ? stop() : preview(d))}>
                      {playing === d.id ? "停止" : "試聽"}
                    </Button>
                    <Button size="sm" onClick={() => apply(d)}>套用</Button>
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed">{d.feel}</p>
                <div className="mt-2 flex flex-col gap-1 overflow-x-auto" role="img" aria-label={`${d.id} 的 ${layers.length} 層節奏器拍點圖`}>
                  {layers.map(([perc, ...beats]) => (
                    <div key={perc} className="flex items-center gap-2">
                      <span className="w-14 shrink-0 text-[11px] text-muted-foreground">{PERC_LABEL[perc] ?? perc}</span>
                      <div className="flex gap-1.5">
                        {Array.from({ length: d.num }, (_, b) => {
                          const pat = beats[b % beats.length] ?? "....";
                          return (
                            <div key={b} className="flex gap-0.5 rounded-sm bg-secondary px-1 py-0.5">
                              {pat.split("").map((c, i) => (
                                <span
                                  key={i}
                                  className={cn(
                                    "block size-2.5 rounded-full",
                                    c === "3" ? "bg-primary" : c === "2" ? "bg-primary/60" : c === "1" ? "bg-primary/30" : "bg-border",
                                  )}
                                />
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function SymbolTable({
  title,
  rows,
  onPick,
}: {
  title: string;
  rows: { code: string; glyph: string; name: string; desc: string }[];
  onPick: (code: string) => void;
}) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-medium">{title}（點按即貼入選取的軌道）</h4>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {rows.map((r) => (
          <li key={r.code}>
            <button type="button" onClick={() => onPick(r.code)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent active:bg-accent">
              <span className="w-16 shrink-0 text-center font-mono text-base text-primary">{r.glyph}</span>
              <span className="min-w-0 text-sm">
                <span className="font-medium">{r.name}</span>
                <span className="block text-xs text-muted-foreground">{r.desc}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const STAGES: { kind: "intro" | "main" | "inter" | "outro"; name: string }[] = [
  { kind: "intro", name: "前奏" },
  { kind: "main", name: "主樂" },
  { kind: "inter", name: "間奏" },
  { kind: "outro", name: "結尾" },
];

function StageInstruments({ project, setProject }: Pick<Props, "project" | "setProject">) {
  const list = INSTRUMENTS.filter(PACKS.find((pk) => pk.id === project.pack)?.filter ?? (() => true));
  const segs = autoPlan(project);
  const rangesOf = (kind: string) => segs.filter((s) => s.kind === kind).map((s) => ({ start: s.from.m, end: s.to.m }));
  const currentOf = (kind: string) => {
    const r = rangesOf(kind)[0];
    return r ? project.spans.upper.find((s) => s.start <= r.end && s.end >= r.start)?.ids[0] ?? "none" : "none";
  };
  const apply = (kind: string, id: string) =>
    setProject((p) => {
      let next = p;
      const ranges = autoPlan(p).filter((s) => s.kind === kind).map((s) => ({ start: s.from.m, end: s.to.m }));
      for (const r of ranges) {
        next = setSpan(next, "upper", r.start, r.end, id === "none" ? [] : [id]);
        next = setSpan(next, "lower", r.start, r.end, id === "none" ? [] : [id]);
      }
      return next;
    });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">各階段選擇</p>
      {STAGES.map((st) => {
        const has = rangesOf(st.kind).length > 0;
        return (
          <div key={st.kind} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-sm">{st.name}：</span>
            <Select value={currentOf(st.kind)} onValueChange={(v) => apply(st.kind, v)} disabled={!has}>
              <SelectTrigger aria-label={`${st.name}樂器`} className="flex-1"><SelectValue placeholder={has ? "樂器名稱" : "此曲沒有這個階段"} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">未選擇</SelectItem>
                {list.map((i) => (
                  <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      })}
    </div>
  );
}

function InstrumentCatalog({ pack, onPick }: { pack: string; onPick: (id: string) => void }) {
  const list = INSTRUMENTS.filter(PACKS.find((p) => p.id === pack)?.filter ?? (() => true));
  const groups = pack === "perc" ? PERC_GROUPS.map((g) => ({ name: g.name, items: list.filter((i) => i.cats.includes(g.id)) })) : Array.from(new Set(list.map((i) => i.sub))).map((s) => ({ name: s, items: list.filter((i) => i.sub === s) }));
  return (
    <div className="flex flex-col gap-2">
      <h4 className="flex items-center gap-1 text-sm font-medium"><Layers className="size-4" aria-hidden="true" />本編制樂器（{list.length}）點按即加入選取的樂器軌</h4>
      {groups.map((g) => (
        <div key={g.name}>
          <p className="mb-1 text-xs font-medium text-primary">{g.name}</p>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map((i) => (
              <Chip key={i.id} onClick={() => onPick(i.id)}>{i.name}</Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function LyricsEditor({ project, setProject, idx, select }: Pick<Props, "project" | "setProject"> & { idx: number; select?: Props["select"] }) {
  const [clip, setClip] = useState("");
  const total = project.measures * project.timeNum;
  const cur = getCell(project, "lyrics", idx);
  const lines = splitLyric(cur);
  const go = (i: number) => select?.({ track: "lyrics", idx: Math.max(0, Math.min(total - 1, i)) });
  const m = Math.floor(idx / project.timeNum);
  const from = Math.max(0, idx - 3);
  const strip = Array.from({ length: Math.min(8, total - from) }, (_, k) => from + k);
  const setLine = (li: number, v: string) =>
    setProject((p) => {
      const l = splitLyric(getCell(p, "lyrics", idx));
      l[li] = v;
      return setCell(p, "lyrics", idx, joinLyric(l));
    });
  const lineLabels = ["上段", "中段", "下段"];

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">第 {m + 1} 小節 第 {(idx % project.timeNum) + 1} 拍歌詞</span>
      <div className="flex gap-1 overflow-x-auto pb-1" role="listbox" aria-label="附近歌詞格">
        {strip.map((i) => {
          const sl = splitLyric(getCell(project, "lyrics", i));
          return (
            <button
              key={i}
              type="button"
              role="option"
              aria-selected={i === idx}
              onClick={() => go(i)}
              className={cn("flex min-w-12 shrink-0 flex-col items-center rounded-md border px-1 py-1 text-xs", i === idx ? "border-primary bg-primary/20" : "border-border bg-secondary")}
            >
              <span className="font-mono text-[10px] text-muted-foreground">{i + 1}</span>
              {sl.map((t, k) => (
                <span key={k} className="h-4 leading-4">{t || "·"}</span>
              ))}
            </button>
          );
        })}
      </div>
      {lineLabels.map((label, li) => (
        <label key={label} className="flex items-center gap-2 text-sm">
          <span className="w-10 shrink-0 text-xs text-muted-foreground">{label}</span>
          <Input value={lines[li]} onChange={(e) => setLine(li, e.target.value)} aria-label={`${label}歌詞`} className="h-9" />
        </label>
      ))}
      <div className="grid grid-cols-4 gap-1.5">
        <Button size="sm" variant="outline" disabled={idx <= 0} onClick={() => go(idx - 1)}>左移</Button>
        <Button size="sm" variant="outline" disabled={idx + 1 >= total} onClick={() => go(idx + 1)}>右移</Button>
        <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "lyrics", idx, 1))}>插入空格</Button>
        <Button size="sm" variant="outline" onClick={() => setProject((p) => shiftCells(p, "lyrics", idx, -1))}>刪除此格</Button>
        <Button size="sm" variant="outline" onClick={() => { setClip(cur); void navigator.clipboard?.writeText(cur).catch(() => {}); }}>複製</Button>
        <Button size="sm" variant="outline" onClick={() => { setClip(cur); setProject((p) => setCell(p, "lyrics", idx, "")); }}>剪下</Button>
        <Button size="sm" variant="outline" disabled={!clip} onClick={() => { setProject((p) => setCell(p, "lyrics", idx, clip)); go(idx + 1); }}>貼上</Button>
        <Button size="sm" variant="outline" onClick={() => setProject((p) => setCell(p, "lyrics", idx, ""))}>清空</Button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {lineLabels.map((label, li) => (
          <Button
            key={label}
            size="sm"
            variant="secondary"
            onClick={() =>
              setProject((p) => {
                const l = splitLyric(getCell(p, "lyrics", idx));
                const tmp = clone(p);
                for (let i = p.measures * p.timeNum - 1; i > idx; i--) {
                  const prev = splitLyric(getCell(tmp, "lyrics", i - 1));
                  const here = splitLyric(getCell(tmp, "lyrics", i));
                  here[li] = prev[li];
                  tmp.cells.lyrics = { ...(tmp.cells.lyrics ?? {}) };
                  const joined = joinLyric(here);
                  if (joined) tmp.cells.lyrics[i] = joined;
                  else delete tmp.cells.lyrics[i];
                }
                l[li] = "";
                return setCell(tmp, "lyrics", idx, joinLyric(l));
              })
            }
          >
            {label}右推
          </Button>
        ))}
      </div>
    </div>
  );
}
