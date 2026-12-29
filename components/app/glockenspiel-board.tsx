"use client";

import { useRef, useState } from "react";

const DEGREE_SEMI: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
const SHARP_DEGREES = new Set([1, 2, 4, 5, 6]);
const SHARP_SPLIT = "32%";
const STEEL_SHARP = "linear-gradient(180deg, #9aa5b3 0%, #6a7685 50%, #3d4654 100%)";
const WOOD_SHARP = "linear-gradient(180deg, #b78346 0%, #8a5a26 55%, #5c3a14 100%)";
const DEGREES_DESC = [7, 6, 5, 4, 3, 2, 1];
const GROUPS = [
  { id: 2, base: 72, name: "高音" },
  { id: 1, base: 60, name: "中音" },
  { id: 0, base: 48, name: "低音" },
];

interface Bar {
  index: number;
  midi: number;
  degree: number;
  octave: number;
}

// 由上到下：高音 7 到 1、中音 7 到 1、低音 7 到 1，共 21 片（越短越高）
const BARS: Bar[] = GROUPS.flatMap((g) => DEGREES_DESC.map((degree) => ({ degree, octave: g.id, midi: g.base + DEGREE_SEMI[degree] }))).map((s, index) => ({ ...s, index }));

const TOP_INSET = 15;
const ROW_COUNT = BARS.length;
const BODY_HEIGHT = "min(34rem, 70dvh)";

const BODY_CLIP = `polygon(${TOP_INSET}% 0, ${100 - TOP_INSET}% 0, 100% 100%, 0 100%)`;
const FRAME_FACE = "linear-gradient(180deg, #2f3a4a 0%, #1b222d 100%)";
const SIDE_FACE = "linear-gradient(180deg, #0f141b 0%, #070a0e 100%)";
const FELT_FACE = "linear-gradient(90deg, #6b1f2a, #8e2f3c 50%, #5a1822)";
const STEEL_FACE = "linear-gradient(180deg, #f6f9fc 0%, #c3ccd6 35%, #8f9aa8 70%, #5f6a78 100%)";
const STEEL_HIT = "linear-gradient(180deg, #ffffff 0%, #ffe9a8 45%, #d9a93a 100%)";
const WOOD_FACE = "linear-gradient(180deg, #f0cf94 0%, #d9a966 40%, #b9803f 75%, #8a5a26 100%)";
const WOOD_HIT = "linear-gradient(180deg, #fff0c8 0%, #f6cf7e 50%, #d9a93a 100%)";
const INK = "#1b222d";

export type BarVariant = "metal" | "wood";

interface Held {
  zone: string | null;
}

interface GlockenspielProps {
  targetMidi?: number;
  variant?: BarVariant;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function GlockenspielBoard({ targetMidi, variant = "metal", onPress, onSound }: GlockenspielProps) {
  const wood = variant === "wood";
  const [active, setActive] = useState<string[]>([]);
  const held = useRef(new Map<number, Held>());

  const latest = useRef({ onPress, onSound });
  latest.current = { onPress, onSound };

  const sync = () => setActive([...held.current.values()].map((h) => h.zone).filter((z): z is string => z !== null));

  const zoneAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-bar]")?.dataset.bar ?? null;

  // 第一下按的主音音條算練習成績；半音音條與手指滑過的音條只發聲
  function strike(zone: string, first: boolean) {
    const [index, side] = zone.split(":");
    const bar = BARS[Number(index)];
    if (side === "s") latest.current.onSound(bar.midi + 1);
    else if (first) latest.current.onPress(bar.midi);
    else latest.current.onSound(bar.midi);
  }

  function release(e: React.PointerEvent<HTMLElement>) {
    if (held.current.delete(e.pointerId)) sync();
  }

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const zone = zoneAt(e.clientX, e.clientY);
      if (!zone) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      held.current.set(e.pointerId, { zone });
      strike(zone, true);
      sync();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const entry = held.current.get(e.pointerId);
      if (!entry) return;
      const zone = zoneAt(e.clientX, e.clientY);
      if (zone === entry.zone) return;
      entry.zone = zone;
      if (zone) strike(zone, false);
      sync();
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  return (
    <section aria-label={wood ? "木琴" : "鐘琴"} className="mx-auto w-full" style={{ filter: "drop-shadow(0 18px 12px rgba(0, 0, 0, 0.45))" }}>
      <div style={{ perspective: 1100, paddingBottom: 18 }}>
        <div className="relative" style={{ height: BODY_HEIGHT, transform: "rotateX(14deg)", transformOrigin: "50% 100%" }}>
          <div aria-hidden className="absolute inset-0" style={{ clipPath: BODY_CLIP, background: SIDE_FACE, transform: "translateY(16px)" }} />
          <div aria-hidden className="absolute inset-0" style={{ clipPath: BODY_CLIP, background: FRAME_FACE, boxShadow: "inset 0 2px 0 rgba(200,215,235,0.35)" }} />

          <div aria-hidden className="pointer-events-none absolute inset-y-[3%]" style={{ left: "30%", width: "7%", background: FELT_FACE, transform: "skewX(-5deg)", opacity: 0.9 }} />
          <div aria-hidden className="pointer-events-none absolute inset-y-[3%]" style={{ right: "30%", width: "7%", background: FELT_FACE, transform: "skewX(5deg)", opacity: 0.9 }} />

          <div
            role="group"
            aria-label="二十一片鋼片，手指上下滑動可彈出滑奏"
            className="absolute inset-0 flex flex-col"
            style={{ touchAction: "none" }}
            {...bind}
          >
            {BARS.map((s) => {
              const f = (s.index + 0.5) / ROW_COUNT;
              const inset = 4 + TOP_INSET * (1 - f);
              const lit = active.includes(String(s.index));
              const sharpLit = active.includes(`${s.index}:s`);
              const hasSharp = SHARP_DEGREES.has(s.degree);
              const name = GROUPS.find((g) => g.id === s.octave)?.name ?? "";
              const mark = s.octave === 2 ? "\u0307" : s.octave === 0 ? "\u0323" : "";
              const groupEnd = s.index === 6 || s.index === 13;
              return (
                <div key={s.index} className="relative min-h-0 flex-1" style={groupEnd ? { borderBottom: "1px solid rgba(200,215,235,0.3)" } : undefined}>
                  <div className="absolute inset-y-[7%]" style={{ left: `${inset}%`, right: `${inset}%` }}>
                    {hasSharp && (
                      <div className="absolute inset-y-0 left-0" style={{ width: `calc(${SHARP_SPLIT} - 3px)` }}>
                        <button
                          type="button"
                          data-bar={`${s.index}:s`}
                          aria-label={`${name}${s.degree} 半音`}
                          onContextMenu={(e) => e.preventDefault()}
                          onKeyDown={(e) => {
                            if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                              e.preventDefault();
                              strike(`${s.index}:s`, true);
                            }
                          }}
                          className="absolute inset-0 select-none rounded-[5px] outline-none transition-[transform,box-shadow] duration-100 focus-visible:ring-2 focus-visible:ring-primary"
                          style={{
                            touchAction: "none",
                            background: sharpLit ? (wood ? WOOD_HIT : STEEL_HIT) : wood ? WOOD_SHARP : STEEL_SHARP,
                            transform: sharpLit ? "translateY(2px) scale(0.99)" : "none",
                            boxShadow: sharpLit ? "0 0 10px 2px rgba(255,225,140,0.9)" : "0 3px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.35)",
                          }}
                        />
                        <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-[10px] font-semibold leading-none" style={{ color: sharpLit ? INK : "#ffffff", textShadow: sharpLit ? "none" : "0 1px 1px rgba(0,0,0,0.7)" }}>
                          {"\u266F"}
                          {s.degree}
                          {mark}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-y-0 right-0" style={{ left: hasSharp ? SHARP_SPLIT : 0 }}>
                      <button
                        type="button"
                        data-bar={s.index}
                        aria-label={`${name}${s.degree}`}
                        onContextMenu={(e) => e.preventDefault()}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                            e.preventDefault();
                            strike(String(s.index), true);
                          }
                        }}
                        className="absolute inset-0 select-none rounded-[5px] outline-none transition-[transform,box-shadow] duration-100 focus-visible:ring-2 focus-visible:ring-primary"
                        style={{
                          touchAction: "none",
                          background: lit ? (wood ? WOOD_HIT : STEEL_HIT) : wood ? WOOD_FACE : STEEL_FACE,
                          transform: lit ? "translateY(2px) scale(0.99)" : "none",
                          boxShadow: lit
                            ? "0 0 10px 2px rgba(255,225,140,0.9), inset 0 1px 0 rgba(255,255,255,0.9)"
                            : "0 3px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -2px 2px rgba(20,28,40,0.35)",
                        }}
                      />
                      {targetMidi === s.midi && <div aria-hidden className="pointer-events-none absolute -inset-0.5 rounded-md ring-2 ring-primary" />}
                      <span aria-hidden className="pointer-events-none absolute left-[14%] top-1/2 z-10 size-1.5 -translate-y-1/2 rounded-full" style={{ background: INK, boxShadow: "inset 0 1px 1px rgba(255,255,255,0.35)" }} />
                      <span aria-hidden className="pointer-events-none absolute right-[14%] top-1/2 z-10 size-1.5 -translate-y-1/2 rounded-full" style={{ background: INK, boxShadow: "inset 0 1px 1px rgba(255,255,255,0.35)" }} />
                      <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-xs font-semibold leading-none" style={{ color: INK }}>
                        {s.degree}
                        {mark}
                      </span>
                    </div>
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
