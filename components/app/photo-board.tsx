"use client";

import type { ComponentType, ReactNode } from "react";
import { CELLO_OPEN } from "./cello-board";
import { CelloArt, ErhuArt, MorinKhuurArt, PipaArt, ShamisenArt, SitarArt, YueqinArt } from "./realistic-art";
import type { ArtProps } from "./realistic-art";
import { ERHU, MORIN_KHUUR, PIPA, SHAMISEN, SITAR, YUEQIN } from "./string-board";
import { InstrumentViewport } from "./instrument-viewport";
import { degreeLabel, usePadSurface } from "./use-pad-surface";

/** 整支樂器轉動的角度（順時針為正），逆時針轉 90 度讓琴頸朝左、琴身朝右 */
export const PHOTO_TURN_DEG = -90;

/** 畫布高度固定為 1000，寬度由原圖比例決定 */
const CANVAS_H = 1000;

/** 彈奏區的位置，全部以畫布本身的百分比表示 */
interface PlayZone {
  cx: number;
  cy: number;
  /** 沿琴弦方向的長度，佔畫布高的百分比 */
  len: number;
  /** 橫跨琴弦的寬度，佔畫布寬的百分比 */
  wid: number;
  /** 琴弦的傾斜角度（順時針為正） */
  tilt?: number;
}

export interface PhotoBoardSpec {
  label: string;
  /** 原圖寬除以高，樂器依這個比例繪製 */
  aspect: number;
  /** 由最高音弦到最低音弦的空弦音 */
  open: number[];
  /** 空弦之後再往下排幾格 */
  steps: number;
  zone: PlayZone;
  /** 這把樂器自己的轉動角度，沒填就用預設；琴身本身有傾斜時用來把琴弦擺平 */
  turn?: number;
  Art: ComponentType<ArtProps>;
  /** 琴弦在彈奏區之外，上方與下方各多延伸多少 */
  reach: [number, number];
  stringColor: string;
  /** 琴弦很細時一開始放大的倍數，沒填就是 1（整件樂器剛好放進視窗） */
  zoom?: number;
  /** 照片上本來就有琴弦時，疊上去的琴弦調淡一點 */
  stringOpacity?: number;
}

interface Props {
  spec: PhotoBoardSpec;
  targetMidi?: number;
  controls?: ReactNode;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function PhotoBoard({ spec, targetMidi, controls, onPress, onSound }: Props) {
  const { aspect, open, steps, zone, Art, reach, stringColor } = spec;
  const turnDeg = spec.turn ?? PHOTO_TURN_DEG;
  const turnRad = (turnDeg * Math.PI) / 180;
  const rows = steps + 1;
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = open[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  // 轉動後外框會變大，視窗要照轉動後的外框算比例，樂器才不會被切到
  const absCos = Math.abs(Math.cos(turnRad));
  const absSin = Math.abs(Math.sin(turnRad));
  const boxW = aspect * absCos + absSin;
  const boxH = absCos + aspect * absSin;
  const turnedAspect = boxW / boxH;
  const tilt = zone.tilt ?? 0;

  const canvasW = aspect * CANVAS_H;
  const L = (zone.len / 100) * CANVAS_H;
  const Wd = (zone.wid / 100) * canvasW;
  const n = open.length;
  const colX = (c: number) => -Wd / 2 + ((c + 0.5) * Wd) / n;
  const stringW = (s: number) => 0.9 + (1 - s / Math.max(1, n - 1)) * 1.7;

  return (
    <InstrumentViewport
      label={spec.label}
      aspect={turnedAspect}
      defaultZoom={spec.zoom ?? 1}
      focus={spec.zoom ? { x: zone.cy / 100, y: 1 - zone.cx / 100 } : { x: 0.5, y: 0.5 }}
      controls={controls}
    >
      <div className="relative h-full w-full">
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: `${(aspect / boxW) * 100}%`,
            height: `${(1 / boxH) * 100}%`,
            transform: `translate(-50%, -50%) rotate(${turnDeg}deg)`,
            filter: "drop-shadow(0 14px 12px rgba(0, 0, 0, 0.35))",
          }}
        >
          <svg viewBox={`0 0 ${canvasW} ${CANVAS_H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <g transform={`translate(${(zone.cx / 100) * canvasW} ${(zone.cy / 100) * CANVAS_H}) rotate(${tilt})`}>
              <Art L={L} Wd={Wd} />
              {Array.from({ length: n }, (_, c) => {
                const s = n - 1 - c;
                const x = colX(c);
                return (
                  <g key={c} opacity={spec.stringOpacity}>
                    <line x1={x + 1.5} y1={-L / 2 - reach[0] + 2} x2={x + 1.5} y2={L / 2 + reach[1] + 2} stroke="#000" strokeOpacity="0.4" strokeWidth={stringW(s)} />
                    <line x1={x} y1={-L / 2 - reach[0]} x2={x} y2={L / 2 + reach[1]} stroke={stringColor} strokeWidth={stringW(s)} strokeLinecap="round" />
                  </g>
                );
              })}
            </g>
          </svg>

          <div
            role="grid"
            aria-label={`${spec.label}琴弦，點格子彈出該弦該格的音，手指縱向滑過可連奏`}
            className="absolute grid"
            style={{
              left: `${zone.cx}%`,
              top: `${zone.cy}%`,
              width: `${zone.wid}%`,
              height: `${zone.len}%`,
              transform: `translate(-50%, -50%) rotate(${tilt}deg)`,
              gridTemplateColumns: `repeat(${n}, 1fr)`,
              gridTemplateRows: `repeat(${rows}, 1fr)`,
              touchAction: "none",
            }}
            {...bind}
          >
            {Array.from({ length: rows }, (_, f) =>
              // 音高最高的弦放右邊，和一般提琴類的看琴方向一致
              Array.from({ length: n }, (_, c) => {
                const s = n - 1 - c;
                const midi = open[s] + f;
                const id = `${s}-${f}`;
                const lit = active.includes(id);
                const label = degreeLabel(midi);
                return (
                  <div key={id} className="relative" style={{ borderTop: f === 0 ? undefined : "1px solid rgba(255, 245, 220, 0.16)" }}>
                    <button
                      type="button"
                      data-pad={id}
                      aria-label={`第${s + 1}弦 第${f}格 ${label ?? ""}`}
                      onContextMenu={(e) => e.preventDefault()}
                      onKeyDown={keyboard(id)}
                      className="absolute inset-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      style={{ touchAction: "none", background: lit ? "rgba(255, 225, 140, 0.55)" : "transparent" }}
                    />
                    {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute inset-0.5 rounded-full ring-2 ring-primary" />}
                    {label && (
                      <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                        <span
                          className="rounded-full px-1 font-mono text-[10px] font-semibold leading-4"
                          style={{ transform: `rotate(${-(turnDeg + tilt)}deg)`, background: lit ? "rgba(255, 240, 184, 0.95)" : "rgba(30, 16, 8, 0.55)", color: lit ? "#3a2412" : "#fff0d7" }}
                        >
                          {label}
                        </span>
                      </span>
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>
    </InstrumentViewport>
  );
}

const SITAR_ZONE = { cx: 43.3, cy: 46.3, len: 45.5, wid: 15.1 };
const PIPA_ZONE = { cx: 48.2, cy: 48, len: 46.5, wid: 7.1 };
const YUEQIN_ZONE = { cx: 48.1, cy: 54, len: 24.5, wid: 5.8 };

export const PHOTO_BOARDS: Record<string, PhotoBoardSpec> = {
  sitar: {
    label: "西塔琴",
    aspect: 596 / 1868,
    open: SITAR.open,
    steps: 12,
    zone: SITAR_ZONE,
    Art: SitarArt,
    reach: [20, 20],
    stringColor: "#f4efe0",
  },
  pipa: {
    label: "琵琶",
    aspect: 980 / 1655,
    open: PIPA.open,
    steps: 12,
    zone: PIPA_ZONE,
    Art: PipaArt,
    reach: [20, 20],
    stringColor: "#f4efe0",
  },
  yueqin: {
    label: "月琴",
    aspect: 966 / 1675,
    open: YUEQIN.open,
    steps: 9,
    zone: YUEQIN_ZONE,
    Art: YueqinArt,
    reach: [20, 20],
    stringColor: "#f4efe0",
  },
  shamisen: {
    label: "三味線",
    aspect: 1050 / 1570,
    open: SHAMISEN.open,
    steps: 12,
  zone: { cx: 49.5, cy: 45, len: 50, wid: 8.1 },
  Art: ShamisenArt,
  reach: [41, 186],
    stringColor: "#f0ecdc",
  },
  morin: {
    label: "馬頭琴",
    aspect: 541 / 1295,
    open: MORIN_KHUUR.open,
    steps: 12,
    zone: { cx: 44.2, cy: 48.8, len: 53.7, wid: 18.5, tilt: 10.1 },
    turn: PHOTO_TURN_DEG - 10.1,
    Art: MorinKhuurArt,
    reach: [60, 160],
    stringColor: "#e8dcb8",
  },
  erhu: {
    label: "二胡",
    aspect: 936 / 1750,
    open: ERHU.open,
    steps: 12,
    zone: { cx: 29.1, cy: 62.4, len: 39.7, wid: 8 },
    Art: ErhuArt,
    reach: [190, 100],
    stringColor: "#e8e2cc",
  },
  cello: {
    label: "大提琴",
    aspect: 1014 / 1620,
    open: CELLO_OPEN,
    steps: 12,
    zone: { cx: 45.9, cy: 44.1, len: 44.4, wid: 14.8 },
    Art: CelloArt,
    reach: [110, 225],
    stringColor: "#e6d8a8",
  },
};
