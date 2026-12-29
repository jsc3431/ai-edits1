"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { LocateFixed, Maximize, Minus, Plus, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MIN_ZOOM = 1;
const MAX_ZOOM = 10;
// 樂器正面微向左轉的角度；負值是右側靠近、左側遠離
const FACE_TURN_DEG = -12;

interface Props {
  label: string;
  /** 樂器圖的寬除以高 */
  aspect: number;
  /** 一開始的放大倍數，1 是整件樂器剛好放進視窗寬度 */
  defaultZoom: number;
  /** 一開始要置中的位置，0 到 1 的比例（最常彈奏的區域） */
  focus: { x: number; y: number };
  /** 固定在視窗上方、隨頁面一起捲動的升降按鈕 */
  controls?: ReactNode;
  /** 縮到最小時以寬度或高度為準放進視窗；直式樂器用 height */
  fit?: "width" | "height";
  children: ReactNode;
}

const MIN_STRETCH = 0.5;
const MAX_STRETCH = 2.5;
const STRETCH_STEP = 0.1;

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
const clampStretch = (s: number) => Math.round(Math.min(MAX_STRETCH, Math.max(MIN_STRETCH, s)) * 100) / 100;

export function InstrumentViewport({ label, aspect, defaultZoom, focus, controls, fit = "width", children }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number; fx: number; fy: number } | null>(null);
  const turned = useRef(false);
  const pageApplied = useRef(0);
  const [zoom, setZoom] = useState(defaultZoom);
  const [stretchX, setStretchX] = useState(1);
  const [stretchY, setStretchY] = useState(1);
  const [screenTurned, setScreenTurned] = useState(false);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      setScreenTurned(
        Math.abs(el.offsetWidth - el.offsetHeight) > 4 &&
          Math.abs(box.width - el.offsetHeight) < 3 &&
          Math.abs(box.height - el.offsetWidth) < 3,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  function changeStretch(axis: "x" | "y", delta: number) {
    const center = currentCenter();
    if (axis === "x") setStretchX((s) => clampStretch(s + delta));
    else setStretchY((s) => clampStretch(s + delta));
    requestAnimationFrame(() => centerOn(center.fx, center.fy));
  }

  function resetStretch() {
    setStretchX(1);
    setStretchY(1);
  }

  function centerOn(fx: number, fy: number) {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = fx * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = fy * el.scrollHeight - el.clientHeight / 2;
  }

  function currentCenter() {
    const el = scroller.current;
    if (!el) return { fx: focus.x, fy: focus.y };
    return {
      fx: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      fy: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
    };
  }

  function zoomTo(next: number, center = currentCenter()) {
    setZoom(clampZoom(next));
    requestAnimationFrame(() => centerOn(center.fx, center.fy));
  }

  useEffect(() => {
    const id = requestAnimationFrame(() => centerOn(focus.x, focus.y));
    return () => cancelAnimationFrame(id);
    // 只在第一次顯示時對準彈奏區
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 電腦上按住 Ctrl 或 Command 再滾動滑鼠滾輪，也能縮放
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => clampZoom(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    const el = scroller.current;
    if (!el) return;
    // 只有落在會發聲位置上的手指留給樂器彈奏；其餘都算空白處，可以拖曳、縮放和帶動頁面
    if (e.target instanceof Element && e.target.closest("[data-pad]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // 手機直立時整個練習畫面被轉了 90 度，螢幕上的拖曳方向要換算成畫面內的方向
    const box = el.getBoundingClientRect();
    turned.current =
      Math.abs(el.offsetWidth - el.offsetHeight) > 4 &&
      Math.abs(box.width - el.offsetHeight) < 3 &&
      Math.abs(box.height - el.offsetWidth) < 3;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom, ...(({ fx, fy }) => ({ fx, fy }))(currentCenter()) };
      drag.current = null;
    } else if (pointers.current.size === 1) {
      drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
      pageApplied.current = 0;
    }
  }

  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const el = scroller.current;
    if (!el || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const start = pinch.current;
      zoomTo(start.zoom * (dist / start.dist), { fx: start.fx, fy: start.fy });
      return;
    }
    const start = drag.current;
    if (!start) return;
    // 手指往哪個方向拖，畫面就往哪個方向移動
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const wantLeft = start.left - (turned.current ? dy : dx);
    const wantTop = start.top - (turned.current ? -dx : dy);
    el.scrollLeft = wantLeft;
    el.scrollTop = wantTop;
    // 視窗拖到盡頭後，多出來的位移交給整個頁面捲動，不會卡在樂器上找不到滑動的點
    const leftover = wantTop - el.scrollTop;
    const delta = leftover - pageApplied.current;
    if (delta !== 0) {
      scrollPageBy(delta);
      pageApplied.current = leftover;
    }
  }

  function scrollPageBy(delta: number) {
    let node: HTMLElement | null = scroller.current?.parentElement ?? null;
    while (node) {
      const overflowY = getComputedStyle(node).overflowY;
      if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) {
        node.scrollTop += delta;
        return;
      }
      node = node.parentElement;
    }
    window.scrollBy(0, delta);
  }

  function pointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    drag.current = null;
  }

  return (
    <section aria-label={label} className="flex h-full min-h-0 w-full flex-col gap-2">
      {controls}
      <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label={`${label}視窗工具 / View tools`}>
        <Button size="icon" variant="outline" className="size-9" aria-label="縮小 / Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => zoomTo(zoom / 1.4)}>
          <ZoomOut className="size-4" />
        </Button>
        <span className="w-12 text-center font-mono text-xs text-muted-foreground" aria-live="polite">{Math.round(zoom * 100)}%</span>
        <Button size="icon" variant="outline" className="size-9" aria-label="放大 / Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomTo(zoom * 1.4)}>
          <ZoomIn className="size-4" />
        </Button>
        <Button size="icon" variant="outline" className="size-9" aria-label="看整件樂器 / Show whole instrument" onClick={() => zoomTo(MIN_ZOOM, { fx: 0.5, fy: 0.5 })}>
          <Maximize className="size-4" />
        </Button>
        <Button size="icon" variant="outline" className="size-9" aria-label="回到彈奏區 / Back to playing area" onClick={() => zoomTo(defaultZoom, focus && { fx: focus.x, fy: focus.y })}>
          <LocateFixed className="size-4" />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5" role="toolbar" aria-label={`${label}單向調整 / Stretch one direction`}>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">寬度</span>
          <Button size="icon" variant="outline" className="size-9" aria-label="寬度加大 / Wider" disabled={stretchX >= MAX_STRETCH} onClick={() => changeStretch("x", STRETCH_STEP)}>
            <Plus className="size-4" />
          </Button>
          <Button size="icon" variant="outline" className="size-9" aria-label="寬度縮小 / Narrower" disabled={stretchX <= MIN_STRETCH} onClick={() => changeStretch("x", -STRETCH_STEP)}>
            <Minus className="size-4" />
          </Button>
          <span className="w-10 text-center font-mono text-xs text-muted-foreground" aria-live="polite">{Math.round(stretchX * 100)}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">高度</span>
          <Button size="icon" variant="outline" className="size-9" aria-label="高度加大 / Taller" disabled={stretchY >= MAX_STRETCH} onClick={() => changeStretch("y", STRETCH_STEP)}>
            <Plus className="size-4" />
          </Button>
          <Button size="icon" variant="outline" className="size-9" aria-label="高度縮小 / Shorter" disabled={stretchY <= MIN_STRETCH} onClick={() => changeStretch("y", -STRETCH_STEP)}>
            <Minus className="size-4" />
          </Button>
          <span className="w-10 text-center font-mono text-xs text-muted-foreground" aria-live="polite">{Math.round(stretchY * 100)}%</span>
        </div>
        <Button size="icon" variant="ghost" className="size-9" aria-label="寬高還原 / Reset width and height" disabled={stretchX === 1 && stretchY === 1} onClick={resetStretch}>
          <RotateCcw className="size-4" />
        </Button>
      </div>
      <div
        ref={scroller}
        className="min-h-0 flex-1 touch-none overflow-auto overscroll-auto rounded-lg border border-border bg-muted/40 p-10"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
      >
        <div
          className={cn("relative", fit === "height" && "mx-auto")}
          style={{
            ...(fit === "height"
              ? { height: `${zoom * stretchY * 100}%`, aspectRatio: String((aspect * stretchX) / stretchY) }
              : { width: `${zoom * stretchX * 100}%`, aspectRatio: String((aspect * stretchX) / stretchY) }),
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `perspective(650px) ${screenTurned ? "rotateX" : "rotateY"}(${FACE_TURN_DEG}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
            }}
          >
            <div
              className="absolute left-0 top-0"
              style={{ width: `${100 / stretchX}%`, height: `${100 / stretchY}%`, transform: `scale(${stretchX}, ${stretchY})`, transformOrigin: "0 0" }}
            >
              {children}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: `linear-gradient(${screenTurned ? "to bottom" : "to left"}, rgba(255,255,255,0.42), rgba(255,255,255,0.14) 45%, rgba(255,255,255,0) 75%)` }}
          />
        </div>
      </div>
    </section>
  );
}
