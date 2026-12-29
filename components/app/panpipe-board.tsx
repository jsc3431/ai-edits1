"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 由左到右由低到高：低音 5 6 7、中音 1 到 7、高音 1，管子越短音越高
const NOTES = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];

const CANE_FACE = "linear-gradient(90deg, #a5782f 0%, #e8c77a 30%, #f2dc9e 50%, #c79b4a 75%, #8a6420 100%)";
const CANE_HIT = "linear-gradient(90deg, #d9a93a 0%, #fff0b8 40%, #fff7d6 55%, #f0c860 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function PanpipeBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label="排笛" className="mx-auto w-full max-w-md" style={{ filter: "drop-shadow(0 16px 10px rgba(0, 0, 0, 0.4))" }}>
      <div className="relative" style={{ height: "min(26rem, 64dvh)" }}>
        <div
          role="group"
          aria-label="十一根竹管，手指在管口上橫向滑過可以像吹奏一樣連奏"
          className="absolute inset-0 flex items-start justify-between gap-[1.5%]"
          style={{ touchAction: "none" }}
          {...bind}
        >
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative flex-1" style={{ height: `${100 - i * 5.5}%` }}>
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none rounded-b-xl outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    touchAction: "none",
                    background: lit ? CANE_HIT : CANE_FACE,
                    boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 3px 0 rgba(60,35,5,0.65), 0 2px 3px rgba(0,0,0,0.4)",
                  }}
                />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[42%] h-1" style={{ background: "linear-gradient(180deg, rgba(90,55,10,0.55), rgba(90,55,10,0))" }} />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[78%] h-1" style={{ background: "linear-gradient(180deg, rgba(90,55,10,0.55), rgba(90,55,10,0))" }} />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1 rounded-xl ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-x-0 top-4 z-10 text-center font-mono text-sm font-semibold" style={{ color: "#3a2305" }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-[-2%] top-[34%] h-4 rounded-full" style={{ background: "linear-gradient(180deg, #7a1f2b, #4a1018)", boxShadow: "0 3px 4px rgba(0,0,0,0.5)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-x-[-2%] top-[62%] h-4 rounded-full" style={{ background: "linear-gradient(180deg, #7a1f2b, #4a1018)", boxShadow: "0 3px 4px rgba(0,0,0,0.5)" }} />
      </div>
      <div aria-hidden className="flex flex-col items-center pb-6">
        <div className="h-8 w-1" style={{ background: "#7a1f2b" }} />
        <div className="size-3 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #e0b94a, #8a6420)" }} />
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="w-1 rounded-b-full" style={{ height: `${44 + (i % 3) * 6}px`, background: "linear-gradient(180deg, #a4262f, #5a1019)" }} />
          ))}
        </div>
      </div>
    </section>
  );
}
