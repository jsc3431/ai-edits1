"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 由左到右：中音 1 到高音 1
const NOTES = [60, 62, 64, 65, 67, 69, 71, 72];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

function useNotePad(onPress: Props["onPress"], onSound: Props["onSound"]) {
  return usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });
}

export function TaishoBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = useNotePad(onPress, onSound);

  return (
    <section aria-label="大正琴" className="mx-auto flex h-full w-full items-center" style={{ filter: "drop-shadow(0 14px 10px rgba(0, 0, 0, 0.45))" }}>
      <div
        className="relative w-full rounded-2xl px-4 pb-4 pt-6"
        style={{
          height: "min(100%, 13rem)",
          background: "linear-gradient(180deg, #d9a35c 0%, #a8702f 55%, #7d4f1c 100%)",
          boxShadow: "inset 0 2px 0 rgba(255,235,200,0.45), inset 0 -8px 16px rgba(0,0,0,0.35)",
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-4 top-3 flex flex-col gap-1.5">
          <div className="h-px" style={{ background: "linear-gradient(180deg, #f2f6fa, #8f9aa8)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          <div className="h-0.5" style={{ background: "linear-gradient(180deg, #f2f6fa, #8f9aa8)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
        </div>
        <div
          role="group"
          aria-label="八個按鍵，由左到右是 1 到 7 和高音 1，手指滑過可以連奏"
          className="grid h-full grid-cols-8 gap-2"
          style={{ touchAction: "none" }}
          {...bind}
        >
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative">
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    touchAction: "none",
                    background: lit ? "linear-gradient(180deg, #fff4c4, #f0c860)" : "linear-gradient(180deg, #fbf6ea, #d8cdb4)",
                    boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 -4px 6px rgba(0,0,0,0.25), 0 2px 3px rgba(0,0,0,0.5)",
                  }}
                />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1 rounded-md ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center pb-3 font-mono text-base font-semibold" style={{ color: "rgba(40,22,8,0.85)" }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function DanBauBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = useNotePad(onPress, onSound);

  return (
    <section aria-label="獨弦琴" className="mx-auto flex h-full w-full items-center" style={{ filter: "drop-shadow(0 14px 10px rgba(0, 0, 0, 0.45))" }}>
      <div className="relative w-full" style={{ height: "min(100%, 10rem)" }}>
        <div
          aria-hidden
          className="absolute inset-0 rounded-lg"
          style={{
            background: "linear-gradient(180deg, #4a2c17 0%, #2a160a 100%)",
            boxShadow: "inset 0 2px 0 rgba(255,225,190,0.25), inset 0 -6px 14px rgba(0,0,0,0.5)",
          }}
        />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2" style={{ background: "linear-gradient(180deg, #f2f6fa, #8f9aa8)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
        <div
          role="group"
          aria-label="一根弦上的八個音點，由左到右是 1 到 7 和高音 1，手指沿著弦滑過就是滑音"
          className="absolute inset-0 grid grid-cols-8"
          style={{ touchAction: "none" }}
          {...bind}
        >
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative">
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ touchAction: "none", background: lit ? "rgba(255,225,140,0.35)" : "transparent" }}
                />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute inset-x-1 inset-y-3 rounded-full ring-2 ring-primary" />}
                <div
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{ background: lit ? "#fff0b8" : "rgba(255,240,215,0.7)", boxShadow: "0 0 0 2px rgba(0,0,0,0.5)" }}
                />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center font-mono text-base font-semibold" style={{ color: lit ? "#fff0b8" : "rgba(255,240,215,0.7)" }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
