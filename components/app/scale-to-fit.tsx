"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

interface Props {
  width: number;
  height: number;
  fit?: "width" | "height";
  children: ReactNode;
}

// 先用固定尺寸排好整張圖，再整張等比例放大縮小，放大時寬高一起變
export function ScaleToFit({ width, height, fit = "width", children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(fit === "height" ? el.clientHeight / height : el.clientWidth / width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width, height, fit]);

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left", visibility: scale ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}
