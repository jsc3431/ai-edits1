"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 八個指孔由左上到右下：中音 1 到 7 與高音 1
const NOTES = [60, 62, 64, 65, 67, 69, 71, 72];

const CLAY = "radial-gradient(ellipse at 35% 25%, #6fb0b3 0%, #3f7f86 45%, #214c55 100%)";
const HOLE_REST = "radial-gradient(circle at 40% 35%, #1b2f33 0%, #0b1618 100%)";
const HOLE_HIT = "radial-gradient(circle at 40% 35%, #fff0b8 0%, #f0c860 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function OcarinaBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label="陶笛" className="mx-auto w-full max-w-xs" style={{ filter: "drop-shadow(0 16px 12px rgba(0, 0, 0, 0.45))" }}>
      <div className="relative mx-auto flex flex-col items-center">
        <div aria-hidden className="h-6 w-10 rounded-t-lg" style={{ background: "linear-gradient(90deg, #214c55, #5a9aa0 50%, #214c55)", boxShadow: "inset 0 -4px 6px rgba(0,0,0,0.4)" }} />
        <div
          role="group"
          aria-label="八個指孔，手指在孔上滑過可以連奏"
          className="relative grid w-full grid-cols-4 gap-3 p-6"
          style={{
            background: CLAY,
            borderRadius: "50% 50% 46% 46% / 62% 62% 38% 38%",
            boxShadow: "inset 0 6px 10px rgba(255,255,255,0.28), inset 0 -14px 20px rgba(0,0,0,0.5)",
            touchAction: "none",
            paddingTop: "3.5rem",
            paddingBottom: "3rem",
          }}
          {...bind}
        >
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative aspect-square">
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    touchAction: "none",
                    background: lit ? HOLE_HIT : HOLE_REST,
                    boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 3px 5px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.3)",
                  }}
                />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1.5 rounded-full ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-sm font-semibold" style={{ color: lit ? "#3a2305" : "rgba(230,245,246,0.85)" }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        <div aria-hidden className="flex flex-col items-center pb-6">
          <div className="h-6 w-1" style={{ background: "#5a1019" }} />
          <div className="size-3 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #e0b94a, #8a6420)" }} />
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="w-1 rounded-b-full" style={{ height: `${40 + (i % 2) * 8}px`, background: "linear-gradient(180deg, #a4262f, #5a1019)" }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
