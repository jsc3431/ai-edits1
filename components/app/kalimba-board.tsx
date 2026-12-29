"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 由低到高 15 根琴齒：低音 5 6 7、中音 1 到 7、高音 1 到 5
const SCALE = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];

// 真實拇指琴：最低音在正中央，其餘音左右交錯往外排列，越外側越高越短
const LAYOUT: number[] = (() => {
  const row: number[] = [0];
  SCALE.forEach((_, i) => {
    if (i === 0) return;
    if (i % 2 === 1) row.unshift(i);
    else row.push(i);
  });
  return row;
})();

const BODY_FACE = "linear-gradient(160deg, #b9783d 0%, #8a5226 55%, #6a3a19 100%)";
const BODY_SIDE = "linear-gradient(180deg, #3d2410 0%, #24140a 100%)";
const TINE_FACE = "linear-gradient(90deg, #8f9aa8 0%, #f2f6fa 35%, #cfd7e0 60%, #7e8896 100%)";
const TINE_HIT = "linear-gradient(90deg, #d9a93a 0%, #fff0b8 45%, #f0c860 70%, #b98a22 100%)";
const BRIDGE_FACE = "linear-gradient(180deg, #d8dde3 0%, #8b95a1 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function KalimbaBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = SCALE[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label="卡林巴（拇指琴）" className="mx-auto w-full max-w-md" style={{ filter: "drop-shadow(0 18px 12px rgba(0, 0, 0, 0.45))" }}>
      <div style={{ perspective: 1100, paddingBottom: 14 }}>
        <div className="relative" style={{ height: "min(30rem, 72dvh)", transform: "rotateX(12deg)", transformOrigin: "50% 100%" }}>
          <div aria-hidden className="absolute inset-0 rounded-2xl" style={{ background: BODY_SIDE, transform: "translateY(14px)" }} />
          <div aria-hidden className="absolute inset-0 rounded-2xl" style={{ background: BODY_FACE, boxShadow: "inset 0 2px 0 rgba(255,230,190,0.4), inset 0 -10px 24px rgba(40,20,5,0.4)" }} />
          <div aria-hidden className="absolute left-1/2 top-[6%] size-[16%] -translate-x-1/2 rounded-full" style={{ background: "#2a170a", boxShadow: "inset 0 3px 6px rgba(0,0,0,0.8), 0 1px 0 rgba(255,220,170,0.4)" }} />

          <div
            role="group"
            aria-label="十五根琴齒，手指在琴齒尖端撥動，可以左右滑動連奏"
            className="absolute inset-x-[5%] bottom-[8%] top-[24%] flex items-end justify-between gap-[1.5%]"
            style={{ touchAction: "none" }}
            {...bind}
          >
            {LAYOUT.map((noteIndex) => {
              const midi = SCALE[noteIndex];
              const length = 100 - noteIndex * 3.2;
              const lit = active.includes(String(noteIndex));
              const label = degreeLabel(midi);
              return (
                <div key={noteIndex} className="relative flex-1" style={{ height: `${length}%` }}>
                  <button
                    type="button"
                    data-pad={noteIndex}
                    aria-label={label ?? String(midi)}
                    onContextMenu={(e) => e.preventDefault()}
                    onKeyDown={keyboard(String(noteIndex))}
                    className="absolute inset-0 select-none rounded-t-md outline-none transition-transform duration-100 focus-visible:ring-2 focus-visible:ring-primary"
                    style={{
                      touchAction: "none",
                      background: lit ? TINE_HIT : TINE_FACE,
                      transform: lit ? "translateY(3px)" : "none",
                      boxShadow: lit ? "0 0 10px 2px rgba(255,225,140,0.9)" : "0 3px 3px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.9)",
                    }}
                  />
                  {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1 rounded-md ring-2 ring-primary" />}
                  <span aria-hidden className="pointer-events-none absolute inset-x-0 top-2 z-10 text-center font-mono text-xs font-semibold" style={{ color: "#1b222d" }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          <div aria-hidden className="pointer-events-none absolute inset-x-[3%] bottom-[16%] h-[3%] rounded-full" style={{ background: BRIDGE_FACE, boxShadow: "0 2px 3px rgba(0,0,0,0.5)" }} />
        </div>
      </div>
    </section>
  );
}
