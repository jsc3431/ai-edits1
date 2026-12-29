"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const LADDER = [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
const OPEN_INDEX = [0, 2, 4, 6, 8, 10, 12];
const DEGREE_OF: Record<number, number> = { 0: 1, 2: 2, 4: 3, 7: 5, 9: 6 };

export interface GuqinStop {
  midi: number;
  semis: number;
  f: number;
}

export interface GuqinString {
  index: number;
  open: number;
  stops: GuqinStop[];
}

// 每根弦的第 0 個定音點是空弦；其餘依弦長比例 1 - 2^(-半音數/12) 排在弦上
export const GUQIN_STRINGS: GuqinString[] = OPEN_INDEX.map((openIndex, index) => {
  const open = LADDER[openIndex];
  const stops: GuqinStop[] = [{ midi: open, semis: 0, f: 0 }];
  for (let j = 1; openIndex + j < LADDER.length; j++) {
    const semis = LADDER[openIndex + j] - open;
    if (semis > 12) break;
    stops.push({ midi: LADDER[openIndex + j], semis, f: 1 - Math.pow(2, -semis / 12) });
  }
  return { index, open, stops };
});

const ROWS = [...GUQIN_STRINGS].reverse();

export const GUQIN_FINGERINGS = [
  { id: "pick", name: "單彈", hint: "點右邊撥弦區彈一根弦" },
  { id: "sweep", name: "抹挑", hint: "手指在撥弦區上下滑過，依序彈出每一根弦" },
  { id: "tremolo", name: "輪指", hint: "按住不放，快速連續彈同一根弦" },
  { id: "harmonic", name: "泛音", hint: "彈出高八度的輕亮音" },
] as const;

export type GuqinFingering = (typeof GUQIN_FINGERINGS)[number]["id"];

const HUI = [1 / 8, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 2 / 5, 1 / 2, 3 / 5, 2 / 3, 3 / 4, 4 / 5, 5 / 6, 7 / 8];
const HUI_NAMES = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三"];
const THICKNESS = [4.4, 3.8, 3.2, 2.6, 2.1, 1.7, 1.4];

const NUT_X = 9;
const SPAN = 86;
const PRESS_END = 0.58;

const CREAM = "#f7e7c6";
const GOLD = "#d9b25f";
const LACQUER = [
  "repeating-linear-gradient(90deg, rgba(255,255,255,0) 0 6px, rgba(255,255,255,0.03) 6px 7px)",
  "linear-gradient(180deg, #4a3a30 0%, #2a1d17 35%, #170f0b 100%)",
].join(", ");
const LACQUER_SHADOW = [
  "inset 0 2px 0 rgba(255,235,210,0.28)",
  "inset 0 -14px 24px rgba(0,0,0,0.55)",
  "0 10px 0 -1px #0a0504",
  "0 18px 26px -8px rgba(0,0,0,0.65)",
].join(", ");
const SILK = "linear-gradient(180deg, #fff8e6 0%, #d9ccaa 50%, #8a7c58 100%)";
const PEARL = "radial-gradient(circle at 35% 30%, #ffffff, #e8e2d2 60%, #a9a290)";
const BAR = "linear-gradient(90deg, #f3d9a4, #c19a4e 55%, #7b5f28)";

function label(midi: number) {
  const degree = DEGREE_OF[midi % 12];
  const mark = midi >= 72 ? "\u0307" : midi < 60 ? "\u0323" : "";
  return `${degree}${mark}`;
}

function groupName(midi: number) {
  return midi >= 72 ? "高音" : midi < 60 ? "低音" : "中音";
}

function nearestStop(string: number, frac: number) {
  const { stops } = GUQIN_STRINGS[string];
  let best = 0;
  for (let i = 1; i < stops.length; i++) {
    if (Math.abs(stops[i].f - frac) < Math.abs(stops[best].f - frac)) best = i;
  }
  return best;
}

interface Held {
  kind: "press" | "pluck" | "tap";
  string: number;
  timer: number | null;
}

interface StopHold {
  stop: number;
  owner: number;
}

interface GuqinProps {
  targetMidi?: number;
  rotated: boolean;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
  onOpenSettings: () => void;
}

export function GuqinBoard({ targetMidi, rotated, onPress, onSound, onOpenSettings }: GuqinProps) {
  const [finger, setFinger] = useState<GuqinFingering>("pick");
  const [holdMode, setHoldMode] = useState<"hold" | "lock">("hold");
  const [pressed, setPressed] = useState<Record<number, number>>({});
  const [plucking, setPlucking] = useState<number[]>([]);
  const [ringing, setRinging] = useState<number[]>([]);
  const stops = useRef(new Map<number, StopHold>());
  const held = useRef(new Map<number, Held>());
  const timers = useRef(new Set<number>());

  const latest = useRef({ finger, holdMode, rotated, onPress, onSound });
  latest.current = { finger, holdMode, rotated, onPress, onSound };

  useEffect(() => {
    const heldMap = held.current;
    const timerSet = timers.current;
    return () => {
      for (const h of heldMap.values()) if (h.timer !== null) window.clearInterval(h.timer);
      heldMap.clear();
      for (const id of timerSet) window.clearTimeout(id);
      timerSet.clear();
    };
  }, []);

  const syncStops = () => setPressed(Object.fromEntries([...stops.current].map(([s, v]) => [s, v.stop])));
  const syncPluck = () => setPlucking([...held.current.values()].filter((h) => h.kind === "pluck").map((h) => h.string));

  function flash(string: number) {
    setRinging((r) => (r.includes(string) ? r : [...r, string]));
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      setRinging((r) => r.filter((x) => x !== string));
    }, 200);
    timers.current.add(id);
  }

  // 琴弦的音高由左手按住的定音點決定，右手撥弦時才發聲；第一下算練習成績
  function pluck(string: number, first: boolean) {
    const { finger: mode, onPress: press, onSound: sound } = latest.current;
    const stop = GUQIN_STRINGS[string].stops[stops.current.get(string)?.stop ?? 0];
    const midi = mode === "harmonic" ? stop.midi + 12 : stop.midi;
    if (first) press(midi);
    else sound(midi);
    flash(string);
  }

  // 直式手機會把畫面轉 90 度，這時沿弦方向是螢幕的垂直方向
  function locate(x: number, y: number) {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-row]");
    if (!row) return null;
    const rect = row.getBoundingClientRect();
    const frac = latest.current.rotated ? (y - rect.top) / rect.height : (x - rect.left) / rect.width;
    return { string: Number(row.dataset.row), frac: Math.min(1, Math.max(0, frac)) };
  }

  function releaseStop(string: number, owner: number) {
    if (stops.current.get(string)?.owner === owner) stops.current.delete(string);
  }

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const loc = locate(e.clientX, e.clientY);
      if (!loc) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const { holdMode: mode, finger: mode2 } = latest.current;
      if (loc.frac < PRESS_END) {
        const idx = nearestStop(loc.string, loc.frac);
        if (mode === "lock") {
          const cur = stops.current.get(loc.string);
          if (cur && cur.stop === idx) stops.current.delete(loc.string);
          else stops.current.set(loc.string, { stop: idx, owner: -1 });
          held.current.set(e.pointerId, { kind: "tap", string: loc.string, timer: null });
        } else {
          stops.current.set(loc.string, { stop: idx, owner: e.pointerId });
          held.current.set(e.pointerId, { kind: "press", string: loc.string, timer: null });
        }
        syncStops();
        return;
      }
      const entry: Held = { kind: "pluck", string: loc.string, timer: null };
      if (mode2 === "tremolo") {
        entry.timer = window.setInterval(() => pluck(entry.string, false), 80);
      }
      held.current.set(e.pointerId, entry);
      pluck(loc.string, true);
      syncPluck();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const entry = held.current.get(e.pointerId);
      if (!entry || entry.kind === "tap") return;
      const loc = locate(e.clientX, e.clientY);
      if (!loc) return;
      if (entry.kind === "press") {
        if (loc.frac >= PRESS_END) return;
        const idx = nearestStop(loc.string, loc.frac);
        if (loc.string !== entry.string) {
          releaseStop(entry.string, e.pointerId);
          entry.string = loc.string;
        }
        const cur = stops.current.get(loc.string);
        if (!cur || cur.stop !== idx || cur.owner !== e.pointerId) {
          stops.current.set(loc.string, { stop: idx, owner: e.pointerId });
        }
        syncStops();
        return;
      }
      if (loc.frac < PRESS_END) return;
      const mode = latest.current.finger;
      if (mode === "pick" || mode === "harmonic") return;
      if (loc.string === entry.string) return;
      entry.string = loc.string;
      if (mode === "sweep") pluck(loc.string, false);
      syncPluck();
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  function release(e: React.PointerEvent<HTMLElement>) {
    const entry = held.current.get(e.pointerId);
    if (!entry) return;
    if (entry.timer !== null) window.clearInterval(entry.timer);
    if (entry.kind === "press") {
      releaseStop(entry.string, e.pointerId);
      syncStops();
    }
    held.current.delete(e.pointerId);
    if (entry.kind === "pluck") syncPluck();
  }

  function chooseHold(mode: "hold" | "lock") {
    setHoldMode(mode);
    stops.current.clear();
    syncStops();
  }

  function nudge(string: number, dir: 1 | -1) {
    const count = GUQIN_STRINGS[string].stops.length;
    const cur = stops.current.get(string)?.stop ?? 0;
    const next = Math.max(0, Math.min(count - 1, cur + dir));
    if (next === 0) stops.current.delete(string);
    else stops.current.set(string, { stop: next, owner: -1 });
    syncStops();
  }

  const chip = (on: boolean) => cn("h-6 shrink-0 rounded-md px-2 text-xs font-medium transition-colors", on ? "" : "active:brightness-125");
  const chipStyle = (on: boolean): React.CSSProperties =>
    on ? { background: GOLD, color: "#2a1608", boxShadow: "0 1px 0 rgba(0,0,0,0.5)" } : { background: "rgba(0,0,0,0.35)", color: CREAM };

  return (
    <section aria-label="古琴" className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl" style={{ background: LACQUER, boxShadow: LACQUER_SHADOW }}>
      <div className="flex shrink-0 flex-wrap items-center gap-1 px-2 py-1" style={{ color: CREAM }}>
        <span className="text-xs">右手</span>
        <div className="flex gap-1" role="group" aria-label="古琴右手指法">
          {GUQIN_FINGERINGS.map((f) => (
            <button key={f.id} type="button" title={f.hint} aria-pressed={f.id === finger} className={chip(f.id === finger)} style={chipStyle(f.id === finger)} onClick={() => setFinger(f.id)}>
              {f.name}
            </button>
          ))}
        </div>
        <span className="ml-1 text-xs">左手</span>
        <div className="flex gap-1" role="group" aria-label="左手按弦方式">
          <button type="button" title="手指按住定音點，放開就回到空弦" aria-pressed={holdMode === "hold"} className={chip(holdMode === "hold")} style={chipStyle(holdMode === "hold")} onClick={() => chooseHold("hold")}>
            按住
          </button>
          <button type="button" title="點一下定音點就固定，再點一次取消，可以單手彈奏" aria-pressed={holdMode === "lock"} className={chip(holdMode === "lock")} style={chipStyle(holdMode === "lock")} onClick={() => chooseHold("lock")}>
            鎖定
          </button>
        </div>
        <button type="button" aria-label="往下看設定與功能" className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-md" style={chipStyle(false)} onClick={onOpenSettings}>
          <ChevronDown className="size-4" />
        </button>
      </div>

      <div aria-hidden className="pointer-events-none relative h-6 shrink-0">
        <div className="absolute inset-y-0" style={{ left: `${NUT_X}%`, width: `${SPAN}%` }}>
          {HUI.map((p, i) => (
            <div key={i} className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-0.5" style={{ left: `${p * 100}%`, color: CREAM }}>
              <span className="text-[9px] leading-none" style={{ opacity: 0.7 }}>{HUI_NAMES[i]}</span>
              <span className="rounded-full" style={{ width: i === 6 ? 9 : 6, height: i === 6 ? 9 : 6, background: PEARL, boxShadow: "0 1px 1px rgba(0,0,0,0.7)" }} />
            </div>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 pb-2">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 z-20 rounded-sm" style={{ left: `${NUT_X - 1}%`, width: "1.1%", background: BAR, boxShadow: "2px 0 3px rgba(0,0,0,0.6)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 z-20 rounded-sm" style={{ left: `${NUT_X + SPAN}%`, width: "1.1%", background: BAR, boxShadow: "2px 0 3px rgba(0,0,0,0.6)" }} />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 rounded-sm"
          style={{ left: `${NUT_X + PRESS_END * SPAN}%`, width: `${(1 - PRESS_END) * SPAN}%`, background: "rgba(255,240,210,0.045)", borderLeft: "1px dashed rgba(247,231,198,0.25)" }}
        />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-20 flex items-center justify-center text-xs font-medium" style={{ width: `${100 - NUT_X - SPAN - 1.1}%`, color: CREAM, writingMode: "vertical-rl", textShadow: "0 1px 1px rgba(0,0,0,0.7)" }}>
          古琴
        </div>

        <div role="group" aria-label="七根弦，左側按弦選定音點，右側撥弦彈奏" className="relative flex h-full flex-col" {...bind}>
          {ROWS.map((g) => {
            const pressedIdx = pressed[g.index] ?? 0;
            const pressedStop = pressedIdx > 0 ? g.stops[pressedIdx] : undefined;
            const lit = plucking.includes(g.index) || ringing.includes(g.index);
            const h = THICKNESS[g.index];
            const current = g.stops[pressedIdx];
            const openTarget = targetMidi === g.open;
            const middle = g.index === 3;
            return (
              <div key={g.index} className="relative min-h-0 flex-1">
                <span
                  aria-hidden
                  className={cn("pointer-events-none absolute left-0 top-1/2 flex -translate-y-1/2 items-center justify-center font-mono text-xs font-semibold leading-none", openTarget && "rounded-md outline outline-2 outline-primary")}
                  style={{ width: `${NUT_X - 2}%`, height: 20, color: CREAM, textShadow: "0 1px 1px rgba(0,0,0,0.7)" }}
                >
                  {label(g.open)}
                </span>
                <span aria-hidden className="pointer-events-none absolute top-1/2 size-2 -translate-y-1/2 rounded-full" style={{ left: `${NUT_X - 3.2}%`, background: BAR, boxShadow: "0 1px 2px rgba(0,0,0,0.7)" }} />
                <button
                  type="button"
                  data-row={g.index}
                  aria-label={`第${g.index + 1}弦 ${groupName(current.midi)}${label(current.midi)}，左側按弦選定音點，右側撥弦。方向鍵左右可切換定音點`}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      nudge(g.index, 1);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      nudge(g.index, -1);
                    } else if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                      e.preventDefault();
                      pluck(g.index, true);
                    }
                  }}
                  className="absolute inset-y-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ left: `${NUT_X}%`, width: `${SPAN}%`, touchAction: "none" }}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-0 w-full rounded-full transition-[transform,box-shadow] duration-100"
                    style={{
                      top: "50%",
                      height: h,
                      marginTop: -h / 2,
                      background: SILK,
                      transform: lit ? "scaleY(2.2)" : "none",
                      boxShadow: lit ? "0 0 8px 2px rgba(255,240,200,0.9)" : "0 1px 1px rgba(0,0,0,0.7)",
                    }}
                  />
                  {pressedStop && (
                    <span aria-hidden className="pointer-events-none absolute left-0 rounded-full" style={{ top: "50%", height: h + 1, marginTop: -(h + 1) / 2, width: `${pressedStop.f * 100}%`, background: "rgba(18,10,6,0.7)" }} />
                  )}
                  {g.stops.slice(1).map((st, i) => {
                    const on = pressedIdx === i + 1;
                    const target = targetMidi === st.midi;
                    return (
                      <span
                        key={st.semis}
                        aria-hidden
                        className={cn("pointer-events-none absolute top-1/2 flex size-[18px] items-center justify-center rounded-full font-mono text-[11px] font-semibold leading-none transition-transform duration-100", target && "outline outline-2 outline-offset-1 outline-primary")}
                        style={{
                          left: `${st.f * 100}%`,
                          transform: `translate(-50%, -50%) scale(${on ? 1.25 : 1})`,
                          background: on ? GOLD : "rgba(23,15,11,0.78)",
                          color: on ? "#2a1608" : CREAM,
                          boxShadow: on ? "0 0 8px 2px rgba(217,178,95,0.85)" : "inset 0 0 0 1px rgba(247,231,198,0.5)",
                        }}
                      >
                        {label(st.midi)}
                      </span>
                    );
                  })}
                  {middle && (
                    <>
                      <span aria-hidden className="pointer-events-none absolute left-[2%] top-[10%] text-[10px]" style={{ color: CREAM, opacity: 0.5 }}>按弦（左手）</span>
                      <span aria-hidden className="pointer-events-none absolute top-[10%] text-[10px]" style={{ left: `${(PRESS_END + 0.04) * 100}%`, color: CREAM, opacity: 0.5 }}>撥弦（右手）</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
