"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type KeyboardLayout = "vertical" | "horizontal";

const WHITE_SEMIS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_AFTER = [0, 1, 3, 4, 5];
const OCTAVES = [
  { id: 2, name: "高音", base: 72 },
  { id: 1, name: "中音", base: 60 },
  { id: 0, name: "低音", base: 48 },
];
const FLAT_NAME: Record<number, string> = { 0: "2", 1: "3", 3: "5", 4: "6", 5: "7" };
const OCTAVE_NAMES = ["低音", "中音", "高音"];

export const WIDE_KEY_HEIGHT = "clamp(6rem, 38cqh, 15rem)";

const WHITE_FACE = "linear-gradient(to bottom, #ffffff, #e9e9e5)";
const BLACK_FACE = "linear-gradient(to bottom, #3b3b3b, #0c0c0c)";
const WHITE_EDGE = "rgba(0, 0, 0, 0.22)";
const BLACK_EDGE = "rgba(0, 0, 0, 0.55)";
const DROP = "rgba(0, 0, 0, 0.30)";

interface KeyProps {
  midi: number;
  octave: number;
  black?: boolean;
  degree: number;
  isTarget: boolean;
  active: boolean;
  touchAction: "none" | "pan-y";
  onPress: (midi: number) => void;
  style?: React.CSSProperties;
  className?: string;
}

function Dots({ octave, position }: { octave: number; position: "above" | "below" }) {
  const show = (octave === 2 && position === "above") || (octave === 0 && position === "below");
  return <span aria-hidden="true" className="block h-2 text-[10px] leading-none">{show ? "\u2022" : ""}</span>;
}

function PianoKey({ midi, octave, black, degree, isTarget, active, touchAction, onPress, style, className }: KeyProps) {
  const [fromKeyboard, setFromKeyboard] = useState(false);
  const down = active || fromKeyboard;
  const depth = black ? 6 : 8;
  const edge = black ? BLACK_EDGE : WHITE_EDGE;
  const shadow = down
    ? `0 1px 0 0 ${edge}, 0 2px 4px -2px ${DROP}`
    : `0 ${depth}px 0 0 ${edge}, 0 ${depth + 3}px 8px -4px ${DROP}`;
  const shift = down ? `translateY(${depth - 1}px)` : "none";
  const label = black ? (
    <span className="flex flex-col items-center text-[11px] font-medium leading-tight">
      <span>{"\u266F"}{degree}</span>
      <span className="opacity-70">{"\u266D"}{FLAT_NAME[degree - 1]}</span>
    </span>
  ) : (
    <span className="flex flex-col items-center font-mono text-xl font-semibold leading-none">
      <Dots octave={octave} position="above" />
      {degree}
      <Dots octave={octave} position="below" />
    </span>
  );
  const aria = black ? `${OCTAVE_NAMES[octave]}升${degree}` : `${OCTAVE_NAMES[octave]}${degree}`;

  return (
    <button
      type="button"
      data-midi={midi}
      aria-label={aria}
      aria-pressed={down}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          setFromKeyboard(true);
          onPress(midi);
        }
      }}
      onKeyUp={() => setFromKeyboard(false)}
      onBlur={() => setFromKeyboard(false)}
      style={{
        ...style,
        boxShadow: shadow,
        transform: shift,
        touchAction,
        background: black ? BLACK_FACE : WHITE_FACE,
        color: black ? "#f5f5f2" : "#1a1a1a",
        borderColor: black ? "#000000" : "#c4c4be",
      }}
      className={cn(
        "flex select-none items-center justify-center rounded-b-md border transition-[transform,box-shadow] duration-75",
        black && "z-10",
        isTarget && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        className,
      )}
    >
      {label}
    </button>
  );
}

interface KeyboardProps {
  layout: KeyboardLayout;
  onPress: (midi: number) => void;
  onGlide?: (midi: number) => void;
  targetMidi?: number;
}

type OctaveProps = {
  base: number;
  id: number;
  name: string;
  active: number[];
  touchAction: "none" | "pan-y";
  onPress: (midi: number) => void;
  targetMidi?: number;
};

function midiAtPoint(x: number, y: number) {
  const key = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-midi]");
  return key ? Number(key.dataset.midi) : null;
}

// 手指按下後在琴鍵上左右滑動，滑過的每個鍵都會依序發聲（滑撥連音）
function useGlide(onPress: (midi: number) => void, onGlide: (midi: number) => void) {
  const pointers = useRef(new Map<number, number | null>());
  const [active, setActive] = useState<number[]>([]);

  const sync = () => setActive([...pointers.current.values()].filter((m): m is number => m !== null));

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const midi = midiAtPoint(e.clientX, e.clientY);
      if (midi === null) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId, midi);
      onPress(midi);
      sync();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      if (!pointers.current.has(e.pointerId)) return;
      const midi = midiAtPoint(e.clientX, e.clientY);
      if (midi === pointers.current.get(e.pointerId)) return;
      pointers.current.set(e.pointerId, midi);
      if (midi !== null) onGlide(midi);
      sync();
    },
    onPointerUp(e: React.PointerEvent<HTMLElement>) {
      if (pointers.current.delete(e.pointerId)) sync();
    },
    onPointerCancel(e: React.PointerEvent<HTMLElement>) {
      if (pointers.current.delete(e.pointerId)) sync();
    },
  };

  return { active, bind };
}

function StackedOctave({ base, id, name, onPress, targetMidi, active, touchAction }: OctaveProps) {
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{name}</p>
      <div className="relative pb-2" style={{ height: 136 }}>
        <div className="flex h-28 gap-0">
          {WHITE_SEMIS.map((semi, d) => (
            <PianoKey
              key={d}
              octave={id}
              degree={d + 1}
              midi={base + semi}
              isTarget={targetMidi === base + semi}
              active={active.includes(base + semi)}
              touchAction={touchAction}
              onPress={onPress}
              className="h-full flex-1 items-end pb-2"
            />
          ))}
        </div>
        {BLACK_AFTER.map((d) => (
          <PianoKey
            key={`b${d}`}
            black
            octave={id}
            degree={d + 1}
            midi={base + WHITE_SEMIS[d] + 1}
            isTarget={targetMidi === base + WHITE_SEMIS[d] + 1}
            active={active.includes(base + WHITE_SEMIS[d] + 1)}
            touchAction={touchAction}
            onPress={onPress}
            style={{ position: "absolute", top: 0, width: "9%", height: 68, left: `calc(${((d + 1) / 7) * 100}% - 4.5%)` }}
          />
        ))}
      </div>
    </div>
  );
}

function WideOctave({ base, id, name, onPress, targetMidi, active, touchAction }: OctaveProps) {
  return (
    <div className="shrink-0" data-octave={id} style={{ width: "calc(7 * var(--kw))" }}>
      <p className="mb-1 pl-1 text-sm font-medium">{name}</p>
      <div className="relative pb-2" style={{ height: WIDE_KEY_HEIGHT }}>
        <div className="flex h-full">
          {WHITE_SEMIS.map((semi, d) => (
            <PianoKey
              key={d}
              octave={id}
              degree={d + 1}
              midi={base + semi}
              isTarget={targetMidi === base + semi}
              active={active.includes(base + semi)}
              touchAction={touchAction}
              onPress={onPress}
              className="h-full min-w-0 flex-1 items-end pb-3"
            />
          ))}
        </div>
        {BLACK_AFTER.map((d) => (
          <PianoKey
            key={`b${d}`}
            black
            octave={id}
            degree={d + 1}
            midi={base + WHITE_SEMIS[d] + 1}
            isTarget={targetMidi === base + WHITE_SEMIS[d] + 1}
            active={active.includes(base + WHITE_SEMIS[d] + 1)}
            touchAction={touchAction}
            onPress={onPress}
            style={{
              position: "absolute",
              top: 0,
              width: "9%",
              height: "60%",
              left: `calc(${((d + 1) / 7) * 100}% - 4.5%)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function WideKeyboard({ onPress, onGlide, targetMidi }: Omit<KeyboardProps, "layout">) {
  const scroller = useRef<HTMLDivElement>(null);
  const { active, bind } = useGlide(onPress, onGlide ?? onPress);

  const jumpToOctave = (id: number, behavior: ScrollBehavior = "smooth") => {
    const el = scroller.current;
    const target = el?.querySelector<HTMLElement>(`[data-octave="${id}"]`);
    if (!el || !target) return;
    const left = target.offsetLeft;
    const width = target.offsetWidth;
    // 低音：最低音貼左邊；中音：置中；高音：最高音貼右邊
    const wanted =
      id === 0 ? left - 4 : id === 2 ? left + width - el.clientWidth + 4 : left + width / 2 - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, wanted), behavior });
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => jumpToOctave(1, "auto"));
    return () => cancelAnimationFrame(frame);
  }, []);

  const moveBy = (fraction: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: el.scrollLeft + el.clientWidth * fraction, behavior: "smooth" });
  };

  const navButton = "h-8 shrink-0 rounded-md border border-border bg-secondary px-3 text-sm font-medium text-secondary-foreground active:bg-accent";

  return (
    <div className="flex flex-col gap-1.5" style={{ ["--kw" as string]: "clamp(2.75rem, calc((100cqh - 4rem) / 7), 5rem)" }}>
      <div className="flex items-center gap-1.5" role="group" aria-label="移動鍵盤位置">
        <button type="button" className={navButton} aria-label="鍵盤往左移" onClick={() => moveBy(-0.7)}>
          &#9664; 左移
        </button>
        {OCTAVES.slice().reverse().map((o) => (
          <button key={o.id} type="button" className={cn(navButton, "flex-1")} onClick={() => jumpToOctave(o.id)}>
            {o.name}
          </button>
        ))}
        <button type="button" className={navButton} aria-label="鍵盤往右移" onClick={() => moveBy(0.7)}>
          右移 &#9654;
        </button>
      </div>
      <div
        ref={scroller}
        role="group"
        aria-label="橫式鍵盤，在琴鍵上左右滑動可彈出滑撥連音"
        className="relative overflow-x-auto overflow-y-hidden"
        style={{ WebkitOverflowScrolling: "touch", overscrollBehaviorX: "contain" }}
        {...bind}
      >
        <div className="flex w-max gap-2" style={{ paddingInline: "20cqw" }}>
          {OCTAVES.slice().reverse().map((o) => (
            <WideOctave key={o.id} {...o} active={active} touchAction="none" onPress={onPress} targetMidi={targetMidi} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StackedKeyboard({ onPress, onGlide, targetMidi }: Omit<KeyboardProps, "layout">) {
  const { active, bind } = useGlide(onPress, onGlide ?? onPress);
  return (
    <div className="flex flex-col gap-2" role="group" aria-label="直式鍵盤，在琴鍵上左右滑動可彈出滑撥連音" {...bind}>
      {OCTAVES.map((o) => (
        <StackedOctave key={o.id} {...o} active={active} touchAction="pan-y" onPress={onPress} targetMidi={targetMidi} />
      ))}
    </div>
  );
}

export function Keyboard3D({ layout, onPress, onGlide, targetMidi }: KeyboardProps) {
  if (layout === "horizontal") {
    return <WideKeyboard onPress={onPress} onGlide={onGlide} targetMidi={targetMidi} />;
  }
  return <StackedKeyboard onPress={onPress} onGlide={onGlide} targetMidi={targetMidi} />;
}
