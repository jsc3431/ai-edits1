"use client";

import { useState } from "react";
import { ImageIcon, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhotoPreview({ src, height = 96 }: { src: string | null; height?: number }) {
  const [zoom, setZoom] = useState(1);
  return (
    <section aria-label="照片預覽" className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-3 py-1">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ImageIcon className="size-3.5" aria-hidden="true" />
          照片預覽
        </span>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="size-7" aria-label="縮小" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}>
            <ZoomOut className="size-4" />
          </Button>
          <span className="w-10 text-center font-mono text-xs">{Math.round(zoom * 100)}%</span>
          <Button size="icon" variant="ghost" className="size-7" aria-label="放大" onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}>
            <ZoomIn className="size-4" />
          </Button>
        </div>
      </div>
      <div style={{ height }} className="overflow-auto overscroll-contain bg-background">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src || "/placeholder.svg"} alt="掃描的樂譜照片" style={{ width: `${zoom * 100}%`, maxWidth: "none" }} />
        ) : (
          <p className="flex h-full items-center justify-center px-4 text-center text-xs text-muted-foreground">
            掃描或選取樂譜照片後會顯示在這裡，方便與下方十二軌對照核對
          </p>
        )}
      </div>
    </section>
  );
}
