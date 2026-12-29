"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 右手八個白鍵：中音 1 到 7 與高音 1
const NOTES = [60, 62, 64, 65, 67, 69, 71, 72];
// 這些白鍵的右邊有黑鍵（升 1、升 2、升 4、升 5、升 6）
const BLACK_AFTER = [0, 1, 3, 4, 5];

const BODY = "linear-gradient(180deg, #8c1d2a 0%, #5e101b 100%)";
const BELLOWS = "repeating-linear-gradient(90deg, #2a2a2e 0px, #2a2a2e 10px, #55555c 12px, #2a2a2e 14px)";
const KEY_REST = "linear-gradient(180deg, #fbf7ec 0%, #e6dfcb 100%)";
const KEY_HIT = "linear-gradient(180deg, #ffe9a6 0%, #f0c860 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function AccordionBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    if (id.startsWith("b")) {
      onSound(NOTES[Number(id.slice(1))] + 1);
      return;
    }
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label="手風琴" className="mx-auto w-full max-w-md" style={{ filter: "drop-shadow(0 16px 12px rgba(0, 0, 0, 0.45))" }}>
      <div aria-hidden className="h-14 rounded-t-xl" style={{ background: BELLOWS, boxShadow: "inset 0 -8px 10px rgba(0,0,0,0.5)" }} />
      <div className="rounded-b-2xl p-3" style={{ background: BODY, boxShadow: "inset 0 3px 0 rgba(255,255,255,0.18), inset 0 -8px 14px rgba(0,0,0,0.45)" }}>
        <div
          role="group"
          aria-label="八個琴鍵，手指在琴鍵上橫向滑過可以連奏"
          className="relative flex h-52 gap-1 rounded-md bg-black/60 p-1"
          style={{ touchAction: "none" }}
          {...bind}
        >
          {BLACK_AFTER.map((i) => {
            const id = `b${i}`;
            const lit = active.includes(id);
            return (
              <button
                key={id}
                type="button"
                data-pad={id}
                aria-label={`升${degreeLabel(NOTES[i]) ?? ""}`}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={keyboard(id)}
                className="absolute top-1 z-20 flex h-[58%] w-[8%] -translate-x-1/2 select-none items-end justify-center rounded-b-md pb-2 font-mono text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary"
                style={{
                  left: `${((i + 1) / NOTES.length) * 100}%`,
                  touchAction: "none",
                  color: "#ffffff",
                  background: lit ? "linear-gradient(180deg, #8a6a1f, #5a430f)" : "linear-gradient(180deg, #2b2b30, #0b0b0d)",
                  boxShadow: lit ? "inset 0 -2px 4px rgba(0,0,0,0.5)" : "0 3px 3px rgba(0,0,0,0.6)",
                }}
              >
                {degreeLabel(NOTES[i])}
              </button>
            );
          })}
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative flex-1">
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none rounded-b-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    touchAction: "none",
                    background: lit ? KEY_HIT : KEY_REST,
                    transform: lit ? "translateY(3px)" : undefined,
                    boxShadow: lit ? "inset 0 -2px 4px rgba(0,0,0,0.3)" : "0 4px 0 #b9b19a, inset 0 -3px 6px rgba(0,0,0,0.15)",
                  }}
                />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute inset-0 rounded-b-md ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 z-10 text-center font-mono text-base font-semibold" style={{ color: "#3a2305" }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        <div aria-hidden className="mt-3 flex justify-center gap-2">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="size-4 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #f3ead2, #8a8168)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          ))}
        </div>
      </div>
      <div aria-hidden className="h-24" style={{ background: BELLOWS, boxShadow: "inset 0 8px 10px rgba(0,0,0,0.5), inset 0 -8px 10px rgba(0,0,0,0.5)" }} />
      <div aria-hidden className="rounded-b-2xl p-3" style={{ background: BODY, boxShadow: "inset 0 3px 0 rgba(255,255,255,0.18), inset 0 -8px 14px rgba(0,0,0,0.45)" }}>
        <div className="grid grid-cols-6 gap-2 rounded-md bg-black/60 p-3">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="aspect-square rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #f3ead2, #8a8168)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          ))}
        </div>
      </div>
      <div aria-hidden className="mx-auto mb-6 mt-2 h-3 w-1/2 rounded-full" style={{ background: "linear-gradient(180deg, #3a2a1a, #1a1008)" }} />
    </section>
  );
}
