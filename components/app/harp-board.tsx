"use client";

import type { CSSProperties, ReactNode } from "react";
import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 由左到右由低到高
const HARP_NOTES = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74];
const KOTO_NOTES = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const GAYAGEUM_NOTES = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74];

export type HarpVariant = "harp" | "koto" | "gayageum";

interface Skin {
  name: string;
  notes: number[];
  count: string;
  /** 每根弦上端的位置（佔整個琴高的百分比） */
  topOf: (i: number, n: number) => number;
  /** 弦區底部留給琴箱的高度（百分比） */
  boxHeight: number;
  string: string;
  stringLit: string;
  stringWidth: number;
  decor: (notes: number[]) => ReactNode;
}

const GRAIN = "repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 9px)";
const center = (i: number, n: number) => ((i + 0.5) / n) * 100;

function KonghouDecor({ notes }: { notes: number[] }) {
  const n = notes.length;
  const top = (i: number) => 5 + 30 * (1 - Math.cos((i / (n - 1)) * (Math.PI / 2)));
  const points = [`0,${top(0) - 2}`, ...notes.map((_, i) => `${center(i, n)},${top(i)}`), `100,${top(n - 1) + 4}`].join(" ");
  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={points} fill="none" stroke="#3a0808" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <polyline points={points} fill="none" stroke="#a82a24" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <polyline points={points} fill="none" stroke="#e0624a" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {notes.map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: `${center(i, n)}%`, top: `${top(i)}%`, background: "radial-gradient(circle at 35% 30%, #fff0b0, #c8922c 70%)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
        />
      ))}
      <div aria-hidden className="pointer-events-none absolute inset-y-[2%] left-0 w-3 rounded-t-full" style={{ background: "linear-gradient(90deg, #4a0a0a, #b02e26 55%, #4a0a0a)" }} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[16%] items-center justify-evenly rounded-b-[2.5rem] rounded-t-md px-6"
        style={{ background: "linear-gradient(180deg, #b02e26 0%, #6a1210 70%, #3a0808 100%)", boxShadow: "inset 0 3px 0 rgba(255,200,170,0.3), inset 0 0 0 3px #d9a441" }}
      >
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="size-2.5 rounded-full" style={{ background: "#2a0505", boxShadow: "0 0 0 2px #d9a441" }} />
        ))}
      </div>
    </>
  );
}

function ZitherBody({ notes, wood, band, edge, bridges, bridgeColor, bridgeSlope, tail }: { notes: number[]; wood: string; band: string; edge: string; bridges: boolean; bridgeColor: string; bridgeSlope: 1 | -1; tail?: boolean }) {
  const n = notes.length;
  const bridgeY = (i: number) => (bridgeSlope > 0 ? 28 + (i / (n - 1)) * 46 : 74 - (i / (n - 1)) * 46);
  const knot = ["#c8302a", "#2a5ea8", "#e0b43a", "#2f8a52", "#f2eede"];
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-[3%] rounded-sm" style={{ background: `${GRAIN}, ${wood}`, boxShadow: `inset 0 0 0 4px ${edge}, inset 0 8px 16px rgba(0,0,0,0.3)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[3%] h-[7%] rounded-t-sm" style={{ background: band, boxShadow: "inset 0 -2px 0 rgba(255,220,150,0.35)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[9%] rounded-b-sm" style={{ background: band, boxShadow: "inset 0 2px 0 rgba(255,220,150,0.35)" }} />
      {bridges &&
        notes.map((_, i) => (
          <span
            key={i}
            aria-hidden
            className="pointer-events-none absolute h-[5%] -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${center(i, n)}%`,
              top: `${bridgeY(i)}%`,
              width: `${70 / n}%`,
              background: bridgeColor,
              clipPath: "polygon(12% 0, 88% 0, 100% 100%, 0 100%)",
              boxShadow: "0 3px 3px rgba(0,0,0,0.5)",
            }}
          />
        ))}
      {tail &&
        notes.map((_, i) => (
          <span
            key={i}
            aria-hidden
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 rounded-full"
            style={{ left: `${center(i, n)}%`, bottom: "2.5%", background: knot[i % knot.length], boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
          />
        ))}
    </>
  );
}

const SKINS: Record<HarpVariant, Skin> = {
  harp: {
    name: "箜篌",
    notes: HARP_NOTES,
    count: "十二",
    topOf: (i, n) => 5 + 30 * (1 - Math.cos((i / (n - 1)) * (Math.PI / 2))),
    boxHeight: 16,
    string: "linear-gradient(90deg, #f4efe0, #b8a878)",
    stringLit: "linear-gradient(90deg, #fff0b8, #f0c860)",
    stringWidth: 2,
    decor: (notes) => <KonghouDecor notes={notes} />,
  },
  koto: {
    name: "日本箏",
    notes: KOTO_NOTES,
    count: "十三",
    topOf: () => 12,
    boxHeight: 9,
    string: "linear-gradient(90deg, #ffffff, #d8d2c0)",
    stringLit: "linear-gradient(90deg, #fff0b8, #f0c860)",
    stringWidth: 3,
    decor: (notes) => (
      <ZitherBody
        notes={notes}
        wood="linear-gradient(180deg, #ecd6a0 0%, #c89f5c 100%)"
        band="linear-gradient(180deg, #2a1a12, #0f0805)"
        edge="#1a0f0a"
        bridges
        bridgeColor="linear-gradient(180deg, #ffffff, #e2dcc8)"
        bridgeSlope={1}
      />
    ),
  },
  gayageum: {
    name: "伽倻琴",
    notes: GAYAGEUM_NOTES,
    count: "十二",
    topOf: () => 12,
    boxHeight: 11,
    string: "linear-gradient(90deg, #f5ecd2, #bba878)",
    stringLit: "linear-gradient(90deg, #fff0b8, #f0c860)",
    stringWidth: 2,
    decor: (notes) => (
      <>
        <ZitherBody
          notes={notes}
          wood="linear-gradient(180deg, #7a4426 0%, #3d1e0e 100%)"
          band="linear-gradient(180deg, #2b140a, #120804)"
          edge="#c88a3c"
          bridges
          bridgeColor="linear-gradient(180deg, #3a1d0e, #1a0c05)"
          bridgeSlope={-1}
          tail
        />
        <span aria-hidden className="pointer-events-none absolute -top-1 right-[5%] size-6 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #a8663a, #3d1e0e)", boxShadow: "0 0 0 2px #c88a3c" }} />
      </>
    ),
  },
};

interface Props {
  variant?: HarpVariant;
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function HarpBoard({ variant = "harp", targetMidi, onPress, onSound }: Props) {
  const skin = SKINS[variant];
  const NOTES = skin.notes;
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label={skin.name} className="mx-auto w-full max-w-md" style={{ filter: "drop-shadow(0 16px 10px rgba(0, 0, 0, 0.4))" }}>
      <div className="relative" style={{ height: "min(26rem, 64dvh)" }}>
        {skin.decor(NOTES)}
        <div
          role="group"
          aria-label={`${skin.count}根弦，手指在弦上橫向滑過可以連奏，像刮奏一樣`}
          className="absolute inset-x-0 top-0 flex items-end"
          style={{ bottom: `${skin.boxHeight}%`, touchAction: "none" }}
          {...bind}
        >
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            const stringStyle: CSSProperties = {
              width: skin.stringWidth + 1,
              background: lit ? skin.stringLit : skin.string,
              boxShadow: lit ? "0 0 8px 2px rgba(255,225,140,0.8)" : "0 0 2px rgba(0,0,0,0.6)",
            };
            return (
              <div key={i} className="relative flex-1" style={{ height: `${100 - skin.topOf(i, NOTES.length)}%` }}>
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ touchAction: "none", background: lit ? "rgba(255,225,140,0.28)" : "transparent" }}
                />
                <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-full" style={stringStyle} />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-x-0.5 inset-y-0 rounded-md ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1 z-10 text-center font-mono text-xs font-semibold" style={{ color: variant === "harp" ? "#fff0d0" : "#f6ead0", textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}>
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
