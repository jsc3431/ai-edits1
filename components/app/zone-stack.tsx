"use client";

import { useRef, useState } from "react";

const HANDLE_HEIGHT = 20;
const MAX_ZONE_HEIGHT = 2400;
const SNAP_CLOSED_BELOW = 24;

export interface ZoneDef {
  id: string;
  title: string;
  body: React.ReactNode;
  defaultHeight: number;
}

interface DragState {
  id: string;
  startY: number;
  startHeight: number;
}

export function ZoneStack({ zones }: { zones: ZoneDef[] }) {
  const dragRef = useRef<DragState | null>(null);
  const lastOpenRef = useRef<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});

  function heightOf(zone: ZoneDef) {
    return heights[zone.id] ?? zone.defaultHeight;
  }

  function startDrag(zone: ZoneDef, e: React.PointerEvent<HTMLElement>) {
    dragRef.current = { id: zone.id, startY: e.clientY, startHeight: heightOf(zone) };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveDrag(e: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const next = Math.min(MAX_ZONE_HEIGHT, Math.max(0, drag.startHeight + (e.clientY - drag.startY)));
    setHeights((h) => ({ ...h, [drag.id]: next }));
  }

  function endDrag(e: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!drag) return;
    setHeights((h) => {
      const current = h[drag.id] ?? drag.startHeight;
      if (current < SNAP_CLOSED_BELOW) return { ...h, [drag.id]: 0 };
      lastOpenRef.current[drag.id] = current;
      return h;
    });
  }

  function toggleZone(zone: ZoneDef) {
    const current = heightOf(zone);
    if (current > 0) {
      lastOpenRef.current[zone.id] = current;
      setHeights((h) => ({ ...h, [zone.id]: 0 }));
    } else {
      setHeights((h) => ({ ...h, [zone.id]: lastOpenRef.current[zone.id] ?? zone.defaultHeight }));
    }
  }

  return (
    <div className="mx-auto min-h-0 w-full max-w-5xl flex-1 overflow-y-auto overscroll-auto">
      {zones.map((zone) => {
        const height = heightOf(zone);
        const collapsed = height <= 0;
        return (
          <section key={zone.id} id={`zone-${zone.id}`} aria-label={zone.title}>
            {!collapsed && (
              <div
                style={{ height }}
                className="overflow-y-auto overscroll-auto bg-background px-3 py-2"
              >
                {zone.body}
              </div>
            )}
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label={`${zone.title}：上下拖動調整高度，輕點收合或展開`}
              onPointerDown={(e) => startDrag(zone, e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDoubleClick={() => toggleZone(zone)}
              style={{ height: HANDLE_HEIGHT, touchAction: "none" }}
              className="flex cursor-row-resize items-center justify-center border-y border-border bg-secondary"
            >
              <span className="h-1 w-12 rounded-full bg-muted-foreground/50" aria-hidden="true" />
            </div>
          </section>
        );
      })}
    </div>
  );
}
