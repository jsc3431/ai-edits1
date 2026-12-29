"use client";

import { useRef, useState } from "react";

const DEGREE_OF: Record<number, number> = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7 };

const SHARP_OF: Record<number, number> = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };

export function degreeLabel(midi: number): string | null {
  const pc = ((midi % 12) + 12) % 12;
  const d = DEGREE_OF[pc] ?? SHARP_OF[pc];
  if (!d) return null;
  const octave = Math.floor(midi / 12) - 5;
  const mark = octave >= 2 ? "\u0308" : octave === 1 ? "\u0307" : octave <= -2 ? "\u0324" : octave === -1 ? "\u0323" : "";
  return `${DEGREE_OF[pc] ? "" : "\u266f"}${d}${mark}`;
}

interface Held {
  id: string | null;
}

// 手指按下的第一個音算練習成績；手指滑過的音只發聲，可以做滑奏與多指同按
export function usePadSurface(strike: (id: string, first: boolean) => void) {
  const [active, setActive] = useState<string[]>([]);
  const held = useRef(new Map<number, Held>());
  const latest = useRef(strike);
  latest.current = strike;

  const sync = () => setActive([...held.current.values()].map((h) => h.id).filter((z): z is string => z !== null));
  const idAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-pad]")?.dataset.pad ?? null;

  function release(e: React.PointerEvent<HTMLElement>) {
    if (held.current.delete(e.pointerId)) sync();
  }

  const bind = {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const id = idAt(e.clientX, e.clientY);
      if (!id) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      held.current.set(e.pointerId, { id });
      latest.current(id, true);
      sync();
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const entry = held.current.get(e.pointerId);
      if (!entry) return;
      const id = idAt(e.clientX, e.clientY);
      if (id === entry.id) return;
      entry.id = id;
      if (id) latest.current(id, false);
      sync();
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  const keyboard = (id: string) => (e: React.KeyboardEvent) => {
    if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
      e.preventDefault();
      latest.current(id, true);
    }
  };

  return { active, bind, keyboard };
}
