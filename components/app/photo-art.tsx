import type { ComponentType } from "react";
import type { ArtProps } from "./realistic-art";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PhotoArtOptions {
  /** 用來區分同一頁上不同照片的裁切範圍，必須唯一 */
  id: string;
  src: string;
  /** 照片尺寸，座標都以這個尺寸的像素表示 */
  size: { w: number; h: number };
  /** 要顯示的範圍，用來切掉截圖多出來的邊 */
  crop: Rect;
  /** 彈奏區中心，以裁切後畫面的百分比表示，要和 PhotoBoard 的 zone 一致 */
  zone: { cx: number; cy: number; tilt?: number };
  /** 照片上不想看到的字（例如編號）：用同一張照片下方乾淨的背景蓋過去 */
  patches?: (Rect & { fromDy: number })[];
}

const CANVAS_H = 1000;

/** 用真實樂器照片當作琴面，彈奏格子疊在照片上的琴弦與琴格位置 */
export function makePhotoArt({ id, src, size, crop, zone, patches = [] }: PhotoArtOptions): ComponentType<ArtProps> {
  const canvasW = (crop.w / crop.h) * CANVAS_H;
  const tilt = zone.tilt ?? 0;

  return function PhotoArt() {
    return (
      <g transform={`rotate(${-tilt}) translate(${-(zone.cx / 100) * canvasW} ${-(zone.cy / 100) * CANVAS_H}) scale(${canvasW / crop.w} ${CANVAS_H / crop.h}) translate(${-crop.x} ${-crop.y})`}>
        <defs>
          <clipPath id={`${id}-crop`}>
            <rect x={crop.x} y={crop.y} width={crop.w} height={crop.h} />
          </clipPath>
          {patches.map((p, i) => (
            <clipPath key={i} id={`${id}-patch-${i}`}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} />
            </clipPath>
          ))}
        </defs>
        <g clipPath={`url(#${id}-crop)`}>
          <image href={src} x={0} y={0} width={size.w} height={size.h} preserveAspectRatio="none" />
          {patches.map((p, i) => (
            <g key={i} clipPath={`url(#${id}-patch-${i})`}>
              <image href={src} x={0} y={-p.fromDy} width={size.w} height={size.h} preserveAspectRatio="none" />
            </g>
          ))}
        </g>
      </g>
    );
  };
}
