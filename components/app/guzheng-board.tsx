"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const DEGREE_SEMI: Record<number, number> = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9 };
const DEGREES_DESC = [6, 5, 3, 2, 1];
const GROUPS = [
  { id: 2, base: 72, name: "高音" },
  { id: 1, base: 60, name: "中音" },
  { id: 0, base: 48, name: "低音" },
];

export interface ZhengString {
  index: number;
  midi: number;
  degree: number;
  octave: number;
}

// 由上到下：高音 6 5 3 2 1、中音 6 5 3 2 1、低音 6 5 3 2 1，共 15 弦
export const ZHENG_STRINGS: ZhengString[] = GROUPS.flatMap((g) =>
  DEGREES_DESC.map((degree) => ({ degree, octave: g.id, midi: g.base + DEGREE_SEMI[degree] })),
).map((s, index) => ({ ...s, index }));

export const FINGERINGS = [
  { id: "pick", name: "勾托", hint: "單點彈奏：點一下彈一根弦" },
  { id: "sweep", name: "刮奏", hint: "手指在弦上滑過，依序彈出每一根弦" },
  { id: "tremolo", name: "搖指", hint: "手指按住不放，快速連續彈奏同一根弦" },
  { id: "octave", name: "大撮", hint: "同時彈出本音與低八度" },
] as const;

export type Fingering = (typeof FINGERINGS)[number]["id"];

const BENDS = [
  { semis: 1, name: "半音" },
  { semis: 2, name: "全音" },
  { semis: 3, name: "小三度" },
];

const NUT_X = 7;
const TAIL_X = 95;
const bridgeX = (i: number) => 40 + 12 * Math.sin((Math.PI * i) / (ZHENG_STRINGS.length - 1));
const thickness = (octave: number) => (octave === 0 ? 3.6 : octave === 1 ? 2.4 : 1.5);

const WOOD = [
  "repeating-linear-gradient(90deg, rgba(60,25,8,0) 0 3px, rgba(60,25,8,0.12) 3px 4px, rgba(255,230,190,0.04) 4px 9px)",
  "linear-gradient(180deg, #9a5630 0%, #74391b 50%, #552611 100%)",
].join(", ");
const WOOD_SHADOW = [
  "inset 0 2px 0 rgba(255,225,180,0.35)",
  "inset 0 -14px 24px rgba(30,10,2,0.5)",
  "0 10px 0 -1px #35180a",
  "0 18px 26px -8px rgba(0,0,0,0.6)",
].join(", ");
const STRING_FACE = "linear-gradient(180deg, #ffffff 0%, #c9c5ba 45%, #7d796e 100%)";
const BRIDGE_FACE = "linear-gradient(90deg, #fff7e0, #cdbf9c 55%, #8f805c)";
const CREAM = "#f7e7c6";

interface Held {
  zone: string | null;
  timer: number | null;
}

interface GuzhengProps {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
  onOpenSettings: () => void;
}

export function GuzhengBoard({ targetMidi, onPress, onSound, onOpenSettings }: GuzhengProps) {
  const [finger, setFinger] = useState<Fingering>("pick");
  const [bend, setBend] = useState(2);
  const [active, setActive] = useState<string[]>([]);
  const held = useRef(new Map<number, Held>());

  const latest = useRef({ finger, bend, onPress, onSound });
  latest.current = { finger, bend, onPress, onSound };

  useEffect(() => {
    const map = held.current;
    return () => {
      for (const h of map.values()) if (h.timer !== null) window.clearInterval(h.timer);
      map.clear();
    };
  }, []);

  const sync = () => setActive([...held.current.values()].map((h) => h.zone).filter((z): z is string => z !== null));

  const zoneAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? null;

  // 右邊（主音）第一下算練習成績；左邊（變音）與滑過的弦只發聲
  function pluck(zone: string, first: boolean) {
    const { finger: mode, bend: semis, onPress: press, onSound: sound } = latest.current;
    const [index, side] = zone.split(":");
    const string = ZHENG_STRINGS[Number(index)];
    const bent = side === "b";
    const midi = bent ? string.midi + semis : string.midi;
    if (first && !bent) press(midi);
    else sound(midi);
    if (mode === "octave") sound(midi - 12);
  }

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const zone = zoneAt(e.clientX, e.clientY);
      if (!zone) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const entry: Held = { zone, timer: null };
      if (latest.current.finger === "tremolo") {
        entry.timer = window.setInterval(() => {
          if (entry.zone) pluck(entry.zone, false);
        }, 80);
      }
      held.current.set(e.pointerId, entry);
      pluck(zone, true);
      sync();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const entry = held.current.get(e.pointerId);
      if (!entry) return;
      const mode = latest.current.finger;
      if (mode === "pick" || mode === "octave") return;
      const zone = zoneAt(e.clientX, e.clientY);
      if (zone === entry.zone) return;
      entry.zone = zone;
      if (zone) pluck(zone, false);
      sync();
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  function release(e: React.PointerEvent<HTMLElement>) {
    const entry = held.current.get(e.pointerId);
    if (!entry) return;
    if (entry.timer !== null) window.clearInterval(entry.timer);
    held.current.delete(e.pointerId);
    sync();
  }

  const chip = (on: boolean) =>
    cn("h-6 shrink-0 rounded-md px-2 text-xs font-medium transition-colors", on ? "" : "active:brightness-125");
  const chipStyle = (on: boolean): React.CSSProperties =>
    on
      ? { background: "#f3d9a4", color: "#3a1d0b", boxShadow: "0 1px 0 rgba(0,0,0,0.4)" }
      : { background: "rgba(0,0,0,0.3)", color: CREAM };

  return (
    <section aria-label="古箏" className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl" style={{ background: WOOD, boxShadow: WOOD_SHADOW }}>
      <div className="flex shrink-0 flex-wrap items-center gap-1 px-2 py-1" style={{ color: CREAM }}>
        <span className="text-xs">指法</span>
        <div className="flex gap-1" role="group" aria-label="古箏指法">
          {FINGERINGS.map((f) => (
            <button key={f.id} type="button" title={f.hint} aria-pressed={f.id === finger} className={chip(f.id === finger)} style={chipStyle(f.id === finger)} onClick={() => setFinger(f.id)}>
              {f.name}
            </button>
          ))}
        </div>
        <span className="ml-1 text-xs">變音</span>
        <div className="flex gap-1" role="group" aria-label="左手按弦變音幅度">
          {BENDS.map((b) => (
            <button key={b.semis} type="button" aria-pressed={b.semis === bend} className={chip(b.semis === bend)} style={chipStyle(b.semis === bend)} onClick={() => setBend(b.semis)}>
              {b.name}
            </button>
          ))}
        </div>
        <button type="button" aria-label="往下看設定與功能" className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-md" style={chipStyle(false)} onClick={onOpenSettings}>
          <ChevronDown className="size-4" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 pb-2">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 z-20 rounded-sm" style={{ left: `${NUT_X}%`, width: "1.2%", background: BRIDGE_FACE, boxShadow: "2px 0 3px rgba(0,0,0,0.5)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 z-20 rounded-sm" style={{ left: `${TAIL_X}%`, width: "1.2%", background: BRIDGE_FACE, boxShadow: "2px 0 3px rgba(0,0,0,0.5)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-20 flex flex-col pb-2" style={{ width: `${100 - TAIL_X - 1.2}%` }}>
          {GROUPS.map((g) => (
            <span key={g.id} className="flex flex-[5] items-center justify-center text-xs font-medium" style={{ color: CREAM, writingMode: "vertical-rl", textShadow: "0 1px 1px rgba(0,0,0,0.6)" }}>
              {g.name}
            </span>
          ))}
        </div>

        <div role="group" aria-label="十五根弦，右邊撥弦彈奏，左邊按弦變音，手指可左右滑動" className="relative flex h-full flex-col" {...bind}>
          {ZHENG_STRINGS.map((s) => {
            const bx = bridgeX(s.index);
            const mainOn = active.includes(`${s.index}:m`);
            const bendOn = active.includes(`${s.index}:b`);
            const lit = mainOn || bendOn;
            const h = thickness(s.octave);
            const name = GROUPS.find((g) => g.id === s.octave)?.name ?? "";
            const mark = s.octave === 2 ? "\u0307" : s.octave === 0 ? "\u0323" : "";
            const watermark = s.index === 7;
            return (
              <div key={s.index} className="relative min-h-0 flex-1" style={s.index === 4 || s.index === 9 ? { borderBottom: "1px solid rgba(255,230,180,0.2)" } : undefined}>
                {targetMidi === s.midi && (
                  <div aria-hidden className="pointer-events-none absolute inset-y-0 rounded-sm bg-primary/30 ring-2 ring-primary" style={{ left: `${bx}%`, width: `${TAIL_X - bx}%` }} />
                )}
                <div
                  aria-hidden
                  className="pointer-events-none absolute rounded-full transition-[transform,box-shadow] duration-100"
                  style={{
                    left: `${NUT_X}%`,
                    width: `${TAIL_X - NUT_X}%`,
                    top: "50%",
                    height: h,
                    marginTop: -h / 2,
                    background: STRING_FACE,
                    transform: lit ? "scaleY(2.2)" : "none",
                    boxShadow: lit ? "0 0 8px 2px rgba(255,240,200,0.9)" : "0 1px 1px rgba(0,0,0,0.6)",
                  }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  data-zone={`${s.index}:b`}
                  aria-label={`${name}${s.degree} 按弦變音`}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                      e.preventDefault();
                      pluck(`${s.index}:b`, true);
                    }
                  }}
                  className="absolute inset-y-0 select-none outline-none"
                  style={{ left: `${NUT_X}%`, width: `${bx - NUT_X}%`, touchAction: "none", background: bendOn ? "rgba(255,240,200,0.16)" : "rgba(0,0,0,0.14)" }}
                >
                  {watermark && <span aria-hidden className="pointer-events-none text-[10px]" style={{ color: CREAM, opacity: 0.45 }}>按弦變音</span>}
                </button>
                <button
                  type="button"
                  data-zone={`${s.index}:m`}
                  aria-label={`${name}${s.degree} 撥弦彈奏`}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                      e.preventDefault();
                      pluck(`${s.index}:m`, true);
                    }
                  }}
                  className="absolute inset-y-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ left: `${bx}%`, width: `${TAIL_X - bx}%`, touchAction: "none", background: mainOn ? "rgba(255,240,200,0.12)" : "transparent" }}
                >
                  {watermark && <span aria-hidden className="pointer-events-none text-[10px]" style={{ color: CREAM, opacity: 0.45 }}>撥弦彈奏</span>}
                </button>
                <div
                  aria-hidden
                  className="pointer-events-none absolute z-10 rounded-[3px]"
                  style={{ left: `${bx}%`, top: "10%", bottom: "10%", width: "1.1%", minWidth: 7, transform: "translateX(-50%)", background: BRIDGE_FACE, boxShadow: "2px 3px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.8)" }}
                />
                <span aria-hidden className="pointer-events-none absolute left-[1.5%] top-1/2 z-10 -translate-y-1/2 font-mono text-xs font-semibold leading-none" style={{ color: CREAM, textShadow: "0 1px 1px rgba(0,0,0,0.6)" }}>
                  {s.degree}
                  {mark}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
