"use client";

import { useEffect, useRef } from "react";
import { SECTIONS } from "@/lib/music/catalog";
import { getCell, parseTokens, sectionName } from "@/lib/music/notation";
import { sfxName } from "@/lib/music/sfx";
import { TRACKS, type CellKey, type Project, type Span } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { JianpuBeat } from "./jianpu";

export type SelectionScope = "beat" | "note" | "measure";

export interface Selection {
  track: string;
  idx: number;
  scope?: SelectionScope;
  note?: number;
}

const LONG_PRESS_MS = 450;

const BEAT_W = 72;
const LABEL_W = 76;
const ROW_H: Record<string, string> = {
  measure: "h-9",
  resonance: "h-12",
  upper: "h-14",
  lower: "h-14",
  lyrics: "h-16",
  };

const ANN_GLYPH: Record<string, string> = {
  tie: "⌒", slur: "‿", stac: "▼", hold: "—", ferm: "𝄐", breath: "∨", rs: "||:", re: ":||",
  v1: "1.", v2: "2.", v3: "3.", v4: "4.", v1_2: "1~2.", v1_3: "1~3.", x2: "×2", x3: "×3", x4: "×4", dc: "D.C.", ds: "D.S.", segno: "𝄋", tocoda: "To⊕", coda: "⊕", fine: "Fine", dim: "dim.", rit: "rit.",
};

function annText(v: string) {
  return v
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => (c.startsWith("ch:") ? c.slice(3) : (ANN_GLYPH[c] ?? c)))
    .join(" ");
}

function spanAt(spans: Span[], m: number) {
  return spans.find((s) => m >= s.start && m <= s.end);
}

export function TrackGrid({
  project,
  selection,
  onSelect,
  cursor,
  playing,
}: {
  project: Project;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
  cursor: number | null;
  playing: boolean;
}) {
  const N = project.timeNum;
  const beats = project.measures * N;
  const width = beats * BEAT_W;
  const scroller = useRef<HTMLDivElement>(null);

  const prevCursor = useRef<number | null>(null);

  useEffect(() => {
    if (!playing || cursor === null || !scroller.current) {
      prevCursor.current = null;
      return;
    }
    const el = scroller.current;
    const x = cursor * BEAT_W;
    const prev = prevCursor.current;
    prevCursor.current = cursor;
    const jumped = prev !== null && (cursor < prev - 0.5 || cursor - prev > 4);
    if (jumped || x < el.scrollLeft + 20 || x > el.scrollLeft + el.clientWidth - LABEL_W - 40) {
      el.scrollLeft = Math.max(0, x - 80);
    }
  }, [cursor, playing]);

  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longFired = useRef(false);

  const isSel = (track: string, idx: number) => selection?.track === track && selection.idx === idx;
  const inSelectedMeasure = (track: string, idx: number) =>
    selection?.scope === "measure" &&
    selection.track === track &&
    Math.floor(selection.idx / N) === Math.floor(idx / N);

  function tapBeat(trackKey: string, i: number, noteCount: number) {
    if (longFired.current) {
      longFired.current = false;
      return;
    }
    const again = isSel(trackKey, i) && selection?.scope !== "measure";
    if (!again || noteCount < 1) {
      onSelect({ track: trackKey, idx: i, scope: "beat" });
      return;
    }
    if ((selection?.scope ?? "beat") === "beat") {
      onSelect({ track: trackKey, idx: i, scope: "note", note: 0 });
      return;
    }
    const next = (selection?.note ?? 0) + 1;
    onSelect(next < noteCount ? { track: trackKey, idx: i, scope: "note", note: next } : { track: trackKey, idx: i, scope: "beat" });
  }

  function startPress(trackKey: string, i: number) {
    longFired.current = false;
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      longFired.current = true;
      onSelect({ track: trackKey, idx: i, scope: "measure" });
    }, LONG_PRESS_MS);
  }

  function endPress() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  function beatRow(key: CellKey, trackKey: string, render: (v: string, activeNote?: number) => React.ReactNode) {
    return Array.from({ length: beats }, (_, i) => {
      const v = getCell(project, key, i);
      const measureHit = inSelectedMeasure(trackKey, i);
      const noteHit = isSel(trackKey, i) && selection?.scope === "note";
      return (
        <button
          key={i}
          onClick={() => tapBeat(trackKey, i, parseTokens(v).length)}
          onPointerDown={() => startPress(trackKey, i)}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onPointerCancel={endPress}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={`${trackKey} ${i + 1}`}
          style={{ width: BEAT_W }}
          className={cn(
            "flex h-full shrink-0 select-none items-center justify-center border-r px-0.5 text-xs",
            i % N === N - 1 ? "border-r-grid-bar" : "border-r-grid-beat",
            measureHit && "bg-accent/50 ring-1 ring-inset ring-primary",
            isSel(trackKey, i) && "bg-primary/25 ring-1 ring-inset ring-primary",
            noteHit && "ring-2 ring-primary",
          )}
        >
          {v ? render(v, noteHit ? (selection?.note ?? 0) : undefined) : null}
        </button>
      );
    });
  }

  function spanRow(trackKey: string, spans: Span[], nameOf: (id: string) => string) {
    const cells: React.ReactNode[] = [];
    for (let m = 0; m < project.measures; ) {
      const s = spanAt(spans, m);
      const end = s ? Math.min(s.end, project.measures - 1) : m;
      const len = end - m + 1;
      cells.push(
        <button
          key={m}
          onClick={() => onSelect({ track: trackKey, idx: m })}
          style={{ width: len * N * BEAT_W }}
          className={cn(
            "flex h-full shrink-0 items-center justify-center gap-1 overflow-hidden border-r border-r-grid-bar px-1 text-xs",
            s && "bg-accent/40 text-foreground",
            isSel(trackKey, m) && "ring-1 ring-inset ring-primary",
          )}
        >
          <span className="truncate">{s ? s.ids.map(nameOf).join(" + ") : ""}</span>
        </button>,
      );
      m = end + 1;
    }
    return cells;
  }

  function measureRow(trackKey: string, render: (m: number) => React.ReactNode) {
    return Array.from({ length: project.measures }, (_, m) => (
      <button
        key={m}
        onClick={() => onSelect({ track: trackKey, idx: m })}
        style={{ width: N * BEAT_W }}
        className={cn(
          "flex h-full shrink-0 items-center justify-center overflow-hidden border-r border-r-grid-bar px-1 text-xs",
          isSel(trackKey, m) && "bg-primary/25 ring-1 ring-inset ring-primary",
        )}
      >
        {render(m)}
      </button>
    ));
  }

  const rowContent = (key: string): React.ReactNode => {
    switch (key) {
      case "measure":
        return Array.from({ length: project.measures }, (_, m) => {
          const sec = project.sections[m];
          return (
            <button
              key={m}
              onClick={() => onSelect({ track: "measure", idx: m })}
              style={{ width: N * BEAT_W }}
              className={cn(
                "flex h-full shrink-0 flex-col items-center justify-center border-r border-r-grid-bar text-[11px] leading-tight",
                isSel("measure", m) && "bg-primary/25 ring-1 ring-inset ring-primary",
                sec && "bg-secondary",
              )}
            >
              <span className="font-mono font-semibold text-primary">{m + 1}</span>
              {sec && <span className="text-[10px] text-muted-foreground">{sectionName(sec)}</span>}
            </button>
          );
        });
      case "insert":
        return beatRow("insert", "insert", (v) => <span className="truncate text-[10px]">{sfxName(v)}</span>);
      case "resonance":
        return beatRow("resonance", "resonance", (v, a) => <JianpuBeat value={v} activeNote={a} />);
      case "transition":
        return measureRow("transition", (m) => <span className="truncate text-[10px]">{project.transition[m] ?? ""}</span>);
      case "annUpper":
        return beatRow("annUpper", "annUpper", (v) => <span className="text-[11px] text-primary">{annText(v)}</span>);
      case "annLower":
        return beatRow("annLower", "annLower", (v) => <span className="text-[11px] text-primary">{annText(v)}</span>);
      case "upper":
        return beatRow("upper", "upper", (v, a) => <JianpuBeat value={v} activeNote={a} />);
      case "lower":
        return beatRow("lower", "lower", (v, a) => <JianpuBeat value={v} activeNote={a} />);
      case "upperInst":
        return spanRow("upperInst", project.spans.upper, (id) => id);
      case "lowerInst":
        return spanRow("lowerInst", project.spans.lower, (id) => id);
      case "rhythm":
        return spanRow("rhythm", project.spans.rhythm, (id) => id);
      case "lyrics":
        return beatRow("lyrics", "lyrics", (v) => <span className="whitespace-pre-line text-center text-[11px] leading-tight">{v}</span>);
      default:
        return null;
    }
  };

  return (
    <div ref={scroller} className="relative overflow-x-auto overscroll-x-contain rounded-lg border border-border bg-card" role="region" aria-label="12 tracks" tabIndex={0}>
      <div className="relative" style={{ width: width + LABEL_W }}>
        {TRACKS.map((t) => {
          const selected = selection?.track === t.key;
          return (
            <div key={t.n} className={cn("flex border-b border-border last:border-b-0", ROW_H[t.key] ?? "h-9", selected && "bg-primary/5")}>
              <div
                style={{ width: LABEL_W }}
                className={cn(
                  "sticky left-0 z-20 flex shrink-0 items-center gap-1 border-r border-border bg-card px-1.5 text-[11px] leading-tight",
                  selected && "bg-primary text-primary-foreground",
                )}
              >
                <span className="font-mono opacity-70">{t.n}</span>
                <span className="font-medium">{t.label}</span>
              </div>
              <div className="flex">{rowContent(t.key)}</div>
            </div>
          );
        })}
        {cursor !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-cursor shadow-[0_0_8px_var(--cursor)]"
            style={{ left: LABEL_W + cursor * BEAT_W }}
          />
        )}
      </div>
    </div>
  );
}

export const SECTION_IDS = SECTIONS.map((s) => s.id);
