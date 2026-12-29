"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 十一個孔，每孔上排吹、下排吸，順著音階排列：低音 1 到高高音 1，共 22 個音
const NOTES = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
const HOLES = 11;

const COVER_FACE = "linear-gradient(180deg, #f4f7fa 0%, #c3ccd6 40%, #8f9aa8 75%, #6a7482 100%)";
const COMB_FACE = "linear-gradient(180deg, #2a2f36 0%, #151a20 100%)";
const PAD_FACE = "linear-gradient(180deg, #3b434d 0%, #232a32 100%)";
const PAD_HIT = "linear-gradient(180deg, #fff0b8 0%, #f0c860 100%)";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function HarmonicaBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pad = (index: number, kind: "blow" | "draw") => {
    const midi = NOTES[index];
    const lit = active.includes(String(index));
    const label = degreeLabel(midi);
    return (
      <div key={index} className="relative min-w-0 flex-1">
        <button
          type="button"
          data-pad={index}
          aria-label={`${kind === "blow" ? "吹" : "吸"} ${label ?? midi}`}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={keyboard(String(index))}
          className="absolute inset-0 select-none rounded-md outline-none transition-transform duration-100 focus-visible:ring-2 focus-visible:ring-primary"
          style={{
            touchAction: "none",
            background: lit ? PAD_HIT : PAD_FACE,
            transform: lit ? "translateY(2px)" : "none",
            boxShadow: lit ? "0 0 10px 2px rgba(255,225,140,0.9)" : "inset 0 2px 3px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.15)",
          }}
        />
        {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-0.5 rounded-md ring-2 ring-primary" />}
        <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center font-mono font-semibold leading-none" style={{ color: lit ? "#3a2a05" : "#eef2f6" }}>
          <span className="text-base">{label}</span>
          <span className="mt-0.5 text-[10px] opacity-70">{kind === "blow" ? "吹" : "吸"}</span>
        </span>
      </div>
    );
  };

  return (
    <section aria-label="口琴" className="mx-auto flex h-full w-full items-center" style={{ filter: "drop-shadow(0 16px 10px rgba(0, 0, 0, 0.45))" }}>
      <div className="relative w-full" style={{ height: "min(100%, 11rem)" }}>
        <div aria-hidden className="absolute inset-0 rounded-xl" style={{ background: COMB_FACE, boxShadow: "inset 0 2px 0 rgba(255,255,255,0.15)" }} />
        <div aria-hidden className="absolute inset-x-0 top-0 h-[12%] rounded-t-xl" style={{ background: COVER_FACE }} />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[12%] rounded-b-xl" style={{ background: COVER_FACE }} />
        <div role="group" aria-label="十一個孔，上排是吹氣的音，下排是吸氣的音" className="absolute inset-x-[3%] inset-y-[14%] flex flex-col gap-[6%]" style={{ touchAction: "none" }} {...bind}>
          <div className="flex min-h-0 flex-1 gap-[1.5%]">{Array.from({ length: HOLES }, (_, h) => pad(h * 2, "blow"))}</div>
          <div className="flex min-h-0 flex-1 gap-[1.5%]">{Array.from({ length: HOLES }, (_, h) => pad(h * 2 + 1, "draw"))}</div>
        </div>
      </div>
    </section>
  );
}
