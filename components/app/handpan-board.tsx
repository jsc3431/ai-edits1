"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 中央是低音 1，外圈七個音場由上方順時針：2 3 4 5 6 7 高音 1
const NOTES = [60, 62, 64, 65, 67, 69, 71, 72];
const RING_RADIUS = 34;

const SHELL_FACE = "radial-gradient(circle at 35% 28%, #7d8794 0%, #4b5560 38%, #262d36 75%, #151a20 100%)";
const FIELD_FACE = "radial-gradient(circle at 38% 30%, #9aa5b2 0%, #5d6773 55%, #333b45 100%)";
const FIELD_HIT = "radial-gradient(circle at 38% 30%, #fff0b8 0%, #f0c860 55%, #b98a22 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function HandpanBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  const field = (index: number, left: number, top: number, size: number) => {
    const midi = NOTES[index];
    const lit = active.includes(String(index));
    const label = degreeLabel(midi);
    return (
      <div key={index} className="absolute" style={{ left: `${left}%`, top: `${top}%`, width: `${size}%`, height: `${size}%`, transform: "translate(-50%, -50%)" }}>
        <button
          type="button"
          data-pad={index}
          aria-label={label ?? String(midi)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={keyboard(String(index))}
          className="absolute inset-0 select-none rounded-full outline-none transition-transform duration-100 focus-visible:ring-2 focus-visible:ring-primary"
          style={{
            touchAction: "none",
            background: lit ? FIELD_HIT : FIELD_FACE,
            transform: lit ? "scale(0.96)" : "none",
            boxShadow: lit
              ? "0 0 14px 3px rgba(255,225,140,0.85), inset 0 2px 4px rgba(255,255,255,0.8)"
              : "inset 0 3px 6px rgba(0,0,0,0.55), inset 0 -2px 3px rgba(255,255,255,0.18), 0 1px 0 rgba(255,255,255,0.15)",
          }}
        />
        {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1 rounded-full ring-2 ring-primary" />}
        <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-base font-semibold" style={{ color: lit ? "#3a2a05" : "#e8edf3" }}>
          {label}
        </span>
      </div>
    );
  };

  return (
    <section aria-label="手碟" className="mx-auto w-full max-w-md" style={{ filter: "drop-shadow(0 20px 14px rgba(0, 0, 0, 0.5))" }}>
      <div style={{ perspective: 1000 }}>
        <div className="relative mx-auto aspect-square w-full" style={{ transform: "rotateX(24deg)", transformOrigin: "50% 80%" }}>
          <div aria-hidden className="absolute inset-0 rounded-full" style={{ background: "#0f1317", transform: "translateY(14px)" }} />
          <div aria-hidden className="absolute inset-0 rounded-full" style={{ background: SHELL_FACE, boxShadow: "inset 0 3px 0 rgba(220,230,245,0.3), inset 0 -10px 22px rgba(0,0,0,0.55)" }} />
          <div aria-hidden className="absolute inset-[4%] rounded-full" style={{ border: "1px solid rgba(220,230,245,0.18)" }} />

          <div role="group" aria-label="手碟八個音場，手指輕敲，可以手指滑過連奏" className="absolute inset-0" style={{ touchAction: "none" }} {...bind}>
            {field(0, 50, 50, 26)}
            {NOTES.slice(1).map((_, i) => {
              const angle = (-90 + (360 / 7) * i) * (Math.PI / 180);
              return field(i + 1, 50 + RING_RADIUS * Math.cos(angle), 50 + RING_RADIUS * Math.sin(angle), 20);
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
