"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

/** 由上到下：高音到低音，十二根弦 */
const NOTES = [74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55];
const SHARP_PCS = new Set([0, 2, 5, 7, 9]);
const KNOT = ["#c8302a", "#2a5ea8", "#e0b43a", "#2f8a52", "#f2eede"];
const GRAIN = "repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0 2px, transparent 2px 8px)";

/** 琴馬沿斜線排開，上面的弦琴馬靠左，下面的靠右 */
const bridgeAt = (i: number) => 34 + (i / (NOTES.length - 1)) * 18;

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function GayageumBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const i = Number(id.slice(0, -1));
    const midi = NOTES[i] + (id.endsWith("s") ? 1 : 0);
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label="伽倻琴，自創版" className="mx-auto h-full min-h-[14rem] w-full" style={{ filter: "drop-shadow(0 12px 8px rgba(0, 0, 0, 0.35))" }}>
      <div className="relative h-full w-full">
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-md" style={{ background: `${GRAIN}, linear-gradient(90deg, #4a2812 0%, #7a4426 45%, #3d1e0e 100%)`, boxShadow: "inset 0 0 0 4px #c88a3c, inset 0 8px 16px rgba(0,0,0,0.35)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[3%] rounded-l-md" style={{ background: "linear-gradient(90deg, #120804, #2b140a)" }} />
        {NOTES.map((_, i) => (
          <span
            key={i}
            aria-hidden
            className="pointer-events-none absolute aspect-square h-[3%] -translate-y-1/2 rounded-full"
            style={{ right: "1.5%", top: `${((i + 0.5) / NOTES.length) * 100}%`, background: KNOT[i % KNOT.length], boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
          />
        ))}
        <div role="group" aria-label="十二根弦，琴馬右側彈全音，左側彈升半音，手指橫向滑過可以連奏" className="absolute inset-y-[1%] left-0 right-[4%] flex flex-col" style={{ touchAction: "none" }} {...bind}>
          {NOTES.map((midi, i) => {
            const label = degreeLabel(midi) ?? String(midi);
            const hasSharp = SHARP_PCS.has(midi % 12);
            const bridge = bridgeAt(i);
            const naturalLit = active.includes(`${i}n`);
            const sharpLit = active.includes(`${i}s`);
            return (
              <div key={i} className="relative flex-1">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-[3%] top-1/2 -translate-y-1/2 rounded-full"
                  style={{ height: 1.5 + (i / 11) * 2, background: naturalLit || sharpLit ? "linear-gradient(180deg, #fff0b8, #f0c860)" : "linear-gradient(180deg, #f5ecd2, #bba878)", boxShadow: naturalLit || sharpLit ? "0 0 8px 2px rgba(255,225,140,0.8)" : "0 0 2px rgba(0,0,0,0.6)" }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 h-[80%] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${bridge}%`, width: "1.4%", minWidth: 6, background: "linear-gradient(90deg, #3a1d0e, #1a0c05)", clipPath: "polygon(0 12%, 100% 0, 100% 100%, 0 88%)", boxShadow: "0 3px 3px rgba(0,0,0,0.5)" }}
                />
                {hasSharp && (
                  <button
                    type="button"
                    data-pad={`${i}s`}
                    aria-label={`升${label}`}
                    onContextMenu={(e) => e.preventDefault()}
                    onKeyDown={keyboard(`${i}s`)}
                    className="absolute inset-y-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    style={{ left: "5%", width: `${bridge - 6}%`, touchAction: "none", background: sharpLit ? "rgba(255,225,140,0.3)" : "rgba(0,0,0,0.18)" }}
                  >
                    <span aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold" style={{ color: "#f6ead0", textShadow: "0 1px 2px rgba(0,0,0,0.9)" }}>
                      {`\u266F${label}`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  data-pad={`${i}n`}
                  aria-label={label}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(`${i}n`)}
                  className="absolute inset-y-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ left: `${bridge + 1}%`, right: 0, touchAction: "none", background: naturalLit ? "rgba(255,225,140,0.3)" : "transparent" }}
                >
                  <span aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-sm font-bold" style={{ color: "#fff4d0", textShadow: "0 1px 2px rgba(0,0,0,0.9)" }}>
                    {label}
                  </span>
                  {targetMidi === midi && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-sm ring-2 ring-primary" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
