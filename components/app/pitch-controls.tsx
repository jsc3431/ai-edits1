"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Accidental = -1 | 0 | 1;
export type OctaveShift = -1 | 0 | 1;

interface HoldButtonProps {
  name: string;
  on: boolean;
  className: string;
  children: ReactNode;
  onChange: (on: boolean) => void;
}

// 只在按住期間有效，手一放開（或手指滑出、被系統中斷）就立刻恢復，不會黏住
function HoldButton({ name, on, className, children, onChange }: HoldButtonProps) {
  const holding = useRef(false);

  const press = () => {
    if (holding.current) return;
    holding.current = true;
    onChange(true);
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    onChange(false);
  };

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={name}
      style={{ touchAction: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        press();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onBlur={release}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          press();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") release();
      }}
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-lg border-2 font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

interface Props {
  accidental: Accidental;
  onAccidental: (value: Accidental) => void;
  octave: OctaveShift;
  onOctave: (value: OctaveShift) => void;
  showOctave: boolean;
  showAccidental: boolean;
}

const OCTAVE_SIZE = "h-11 w-14 text-sm";
const ACCIDENTAL_SIZE = "h-11 w-11 font-serif text-xl";

export function PitchControls({ accidental, onAccidental, octave, onOctave, showOctave, showAccidental }: Props) {
  if (!showOctave && !showAccidental) return null;

  const shifted = accidental !== 0 || octave !== 0;
  const shiftedText = `目前${octave === 1 ? "高八度" : octave === -1 ? "低八度" : ""}${accidental === 1 ? "升半音" : accidental === -1 ? "降半音" : ""}，不計分，可自由試聽。`;

  return (
    <div role="group" aria-label="變音按鈕 / Pitch buttons" className="flex w-full flex-nowrap items-center justify-center gap-3">
      {showOctave && (
        <div role="group" aria-label="高中低音 / Octave" className="flex items-center gap-1">
          <HoldButton name="低八度 Low octave" on={octave === -1} className={OCTAVE_SIZE} onChange={(on) => onOctave(on ? -1 : octave === -1 ? 0 : octave)}>
            低音
          </HoldButton>
          <div
            aria-hidden="true"
            className={cn(
              "flex shrink-0 select-none items-center justify-center rounded-lg border-2 text-xs font-bold transition-colors",
              OCTAVE_SIZE,
              shifted ? "border-border bg-muted text-muted-foreground" : "border-primary/50 bg-primary/10 text-foreground",
            )}
          >
            {shifted ? "不計分" : "中音"}
          </div>
          <HoldButton name="高八度 High octave" on={octave === 1} className={OCTAVE_SIZE} onChange={(on) => onOctave(on ? 1 : octave === 1 ? 0 : octave)}>
            高音
          </HoldButton>
        </div>
      )}
      {showAccidental && (
        <div role="group" aria-label="升降半音 / Flat and sharp" className="flex items-center gap-1">
          <HoldButton name="降半音 Flat" on={accidental === -1} className={ACCIDENTAL_SIZE} onChange={(on) => onAccidental(on ? -1 : accidental === -1 ? 0 : accidental)}>
            {"\u266D"}
          </HoldButton>
          <HoldButton name="升半音 Sharp" on={accidental === 1} className={ACCIDENTAL_SIZE} onChange={(on) => onAccidental(on ? 1 : accidental === 1 ? 0 : accidental)}>
            {"\u266F"}
          </HoldButton>
        </div>
      )}
      <p role="status" className="sr-only">
        {shifted ? shiftedText : "目前是中音"}
      </p>
    </div>
  );
}
