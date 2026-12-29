"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const DEGREE_SEMI: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
const DEGREES_DESC = [7, 6, 5, 4, 3, 2, 1];
const GROUPS = [
  { id: 2, base: 72, name: "高音" },
  { id: 1, base: 60, name: "中音" },
  { id: 0, base: 48, name: "低音" },
];

export interface YangqinString {
  index: number;
  midi: number;
  degree: number;
  octave: number;
}

// 由上到下：高音 7 6 5 4 3 2 1、中音 7 6 5 4 3 2 1、低音 7 6 5 4 3 2 1，共 21 弦（越短越高）
export const YANGQIN_STRINGS: YangqinString[] = GROUPS.flatMap((g) =>
  DEGREES_DESC.map((degree) => ({ degree, octave: g.id, midi: g.base + DEGREE_SEMI[degree] })),
).map((s, index) => ({ ...s, index }));

const TOP_INSET = 17;
const BRIDGE_AT = 34;
const ROW_COUNT = YANGQIN_STRINGS.length;
const BODY_HEIGHT = "min(34rem, 70dvh)";

const BODY_CLIP = `polygon(${TOP_INSET}% 0, ${100 - TOP_INSET}% 0, 100% 100%, 0 100%)`;
const PANEL_CLIP = `polygon(${TOP_INSET + 1.6}% 2.4%, ${98.4 - TOP_INSET}% 2.4%, 98.4% 97.6%, 1.6% 97.6%)`;

const RIM_FACE = "linear-gradient(180deg, #7a3b22 0%, #5a2615 100%)";
const SIDE_FACE = "linear-gradient(180deg, #3a1609 0%, #200a03 100%)";
const PANEL_FACE = [
  "repeating-linear-gradient(90deg, rgba(40,15,5,0) 0 5px, rgba(40,15,5,0.1) 5px 6px, rgba(255,225,185,0.04) 6px 13px)",
  "linear-gradient(180deg, #b87445 0%, #a05f35 55%, #8b4d29 100%)",
].join(", ");
const STRING_FACE = "linear-gradient(180deg, #fff8e0 0%, #d8b867 50%, #8a6d2c 100%)";
const BRIDGE_FACE = "linear-gradient(90deg, #fff4d3, #c9a85a 55%, #7d6128)";
const CREAM = "#f8e9c8";

interface Held {
  zone: string | null;
}

interface YangqinProps {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function YangqinBoard({ targetMidi, onPress, onSound }: YangqinProps) {
  const [active, setActive] = useState<string[]>([]);
  const held = useRef(new Map<number, Held>());

  const latest = useRef({ onPress, onSound });
  latest.current = { onPress, onSound };

  const sync = () => setActive([...held.current.values()].map((h) => h.zone).filter((z): z is string => z !== null));

  const zoneAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? null;

  // 右邊（主音）第一下算練習成績；左邊（半音）與滑過的弦只發聲
  function pluck(zone: string, first: boolean) {
    const [index, side] = zone.split(":");
    const string = YANGQIN_STRINGS[Number(index)];
    const sharp = side === "s";
    const midi = sharp ? string.midi + 1 : string.midi;
    if (first && !sharp) latest.current.onPress(midi);
    else latest.current.onSound(midi);
  }

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const zone = zoneAt(e.clientX, e.clientY);
      if (!zone) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      held.current.set(e.pointerId, { zone });
      pluck(zone, true);
      sync();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const entry = held.current.get(e.pointerId);
      if (!entry) return;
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
    if (held.current.delete(e.pointerId)) sync();
  }

  return (
    <section aria-label="揚琴" className="mx-auto w-full" style={{ filter: "drop-shadow(0 18px 12px rgba(0, 0, 0, 0.45))" }}>
      <div style={{ perspective: 1100, paddingBottom: 18 }}>
        <div className="relative" style={{ height: BODY_HEIGHT, transform: "rotateX(14deg)", transformOrigin: "50% 100%" }}>
          <div aria-hidden className="absolute inset-0" style={{ clipPath: BODY_CLIP, background: SIDE_FACE, transform: "translateY(16px)" }} />
          <div aria-hidden className="absolute inset-0" style={{ clipPath: BODY_CLIP, background: RIM_FACE, boxShadow: "inset 0 2px 0 rgba(255,225,180,0.4)" }} />
          <div aria-hidden className="absolute inset-0" style={{ clipPath: PANEL_CLIP, background: PANEL_FACE }} />

          <div
            role="group"
            aria-label="二十一根弦，右邊撥弦彈奏，左邊彈高半音，手指上下滑動可彈出滑撥連音"
            className="absolute inset-0 flex flex-col"
            style={{ touchAction: "none" }}
            {...bind}
          >
            {YANGQIN_STRINGS.map((s) => {
              const f = (s.index + 0.5) / ROW_COUNT;
              const inset = 3.4 + TOP_INSET * (1 - f);
              const mainOn = active.includes(`${s.index}:m`);
              const sharpOn = active.includes(`${s.index}:s`);
              const lit = mainOn || sharpOn;
              const name = GROUPS.find((g) => g.id === s.octave)?.name ?? "";
              const mark = s.octave === 2 ? "\u0307" : s.octave === 0 ? "\u0323" : "";
              const groupEnd = s.index === 6 || s.index === 13;
              const groupLabel = s.degree === 4;
              return (
                <div key={s.index} className="relative min-h-0 flex-1" style={groupEnd ? { borderBottom: "1px solid rgba(255,235,200,0.35)" } : undefined}>
                  <div className="absolute inset-y-0" style={{ left: `${inset}%`, right: `${inset}%` }}>
                    {targetMidi === s.midi && (
                      <div aria-hidden className="pointer-events-none absolute inset-y-0 rounded-sm bg-primary/35 ring-2 ring-primary" style={{ left: `${BRIDGE_AT}%`, right: 0 }} />
                    )}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 rounded-full transition-[transform,box-shadow] duration-100"
                      style={{
                        top: "50%",
                        height: s.octave === 0 ? 3 : s.octave === 1 ? 2.2 : 1.6,
                        marginTop: -1.1,
                        background: STRING_FACE,
                        transform: lit ? "scaleY(2.4)" : "none",
                        boxShadow: lit ? "0 0 8px 2px rgba(255,238,190,0.95)" : "0 1px 1px rgba(0,0,0,0.55)",
                      }}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      data-zone={`${s.index}:s`}
                      aria-label={`${name}${s.degree} 半音`}
                      onContextMenu={(e) => e.preventDefault()}
                      onKeyDown={(e) => {
                        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                          e.preventDefault();
                          pluck(`${s.index}:s`, true);
                        }
                      }}
                      className="absolute inset-y-0 left-0 select-none outline-none"
                      style={{ width: `${BRIDGE_AT}%`, touchAction: "none", background: sharpOn ? "rgba(255,240,200,0.2)" : "rgba(0,0,0,0.1)" }}
                    />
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
                      className="absolute inset-y-0 right-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      style={{ left: `${BRIDGE_AT}%`, touchAction: "none", background: mainOn ? "rgba(255,240,200,0.16)" : "transparent" }}
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute z-10 rounded-[3px]"
                      style={{ left: `${BRIDGE_AT}%`, top: "12%", bottom: "12%", width: 7, transform: "translateX(-50%)", background: BRIDGE_FACE, boxShadow: "2px 3px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.8)" }}
                    />
                    <span aria-hidden className="pointer-events-none absolute left-1 top-1/2 z-10 -translate-y-1/2 text-[10px] leading-none" style={{ color: CREAM, opacity: 0.75, textShadow: "0 1px 1px rgba(0,0,0,0.6)" }}>
                      {s.degree === 3 || s.degree === 7 ? null : (
  <>
    {"\u266F"}
    {s.degree}
    {mark}
  </>
)}
                    </span>
                    <span aria-hidden className={cn("pointer-events-none absolute right-1 top-1/2 z-10 -translate-y-1/2 font-mono text-xs font-semibold leading-none")} style={{ color: CREAM, textShadow: "0 1px 1px rgba(0,0,0,0.6)" }}>
                      {s.degree}
                      {mark}
                    </span>
                    {groupLabel && (
                      <span aria-hidden className="pointer-events-none absolute left-[42%] top-1/2 z-10 -translate-y-1/2 text-[11px] font-medium leading-none" style={{ color: CREAM, opacity: 0.6 }}>
                        {name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
