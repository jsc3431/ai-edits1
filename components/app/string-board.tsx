"use client";

import type { CSSProperties, ReactNode } from "react";
import { degreeLabel, usePadSurface } from "./use-pad-surface";

type HeadKind = "angled" | "small" | "wedge" | "hook" | "paddle" | "spade" | "short" | "scroll" | "horse" | "pegbox" | "bent" | "bentDark" | "thin";
type BodyKind = "guitar" | "ukulele" | "eguitar" | "ebass" | "yueqin" | "ruan" | "liuqin" | "pipa" | "banjo" | "mandolin" | "violin" | "erhu" | "shamisen" | "morin" | "sitar" | "oud";

export interface StringTuning {
  label: string;
  /** 由最高音弦（畫面最上面）到最低音弦的空弦音 */
  open: number[];
  frets: number;
  neck?: string;
  ink?: string;
  /** 指板左邊的琴頭與調弦軸 */
  head?: HeadKind;
  /** 指板右邊露出的琴身 */
  body?: BodyKind;
  /** 木品（中國彈撥樂器）或金屬品絲 */
  fret?: "wire" | "wood" | "none";
}

export const UKULELE: StringTuning = { label: "烏克麗麗", open: [69, 64, 60, 67], frets: 9, head: "small", body: "ukulele" };
export const GUITAR: StringTuning = { label: "木吉他", open: [64, 59, 55, 50, 45, 40], frets: 12, head: "angled", body: "guitar" };
export const SHAMISEN: StringTuning = {
  label: "三味線",
  open: [67, 62, 55],
  frets: 12,
  neck: "linear-gradient(180deg, #3a2217 0%, #1c0f09 100%)",
  head: "thin",
  body: "shamisen",
  fret: "none",
};
export const OUD: StringTuning = {
  label: "烏德琴",
  open: [67, 62, 57, 52, 47],
  frets: 12,
  neck: "linear-gradient(180deg, #c48d52 0%, #8d5c2c 100%)",
  ink: "rgba(40,22,8,0.75)",
  head: "bent",
  body: "oud",
  fret: "none",
};
export const SITAR: StringTuning = {
  label: "西塔琴",
  open: [69, 64, 60, 55, 50, 45],
  frets: 12,
  neck: "linear-gradient(180deg, #7a3a1e 0%, #3f1a0c 100%)",
  head: "bentDark",
  body: "sitar",
  fret: "wood",
};
export const MORIN_KHUUR: StringTuning = {
  label: "馬頭琴",
  open: [67, 60],
  frets: 12,
  neck: "linear-gradient(180deg, #6a1f24 0%, #36090e 100%)",
  head: "horse",
  body: "morin",
  fret: "none",
};

export const PIPA: StringTuning = {
  label: "琵琶",
  open: [69, 64, 62, 57],
  frets: 12,
  neck: "linear-gradient(180deg, #5b2a1a 0%, #2e130a 100%)",
  head: "hook",
  body: "pipa",
  fret: "wood",
};
export const YUEQIN: StringTuning = {
  label: "月琴",
  open: [74, 67, 62, 55],
  frets: 9,
  neck: "linear-gradient(180deg, #a9743f 0%, #6e4620 100%)",
  ink: "rgba(40,22,8,0.75)",
  head: "short",
  body: "yueqin",
  fret: "wood",
};
export const LIUQIN: StringTuning = {
  label: "柳琴",
  open: [76, 69, 64, 57],
  frets: 12,
  neck: "linear-gradient(180deg, #8a4f2b 0%, #4b2814 100%)",
  head: "spade",
  body: "liuqin",
  fret: "wood",
};
export const RUAN: StringTuning = {
  label: "中阮",
  open: [69, 62, 55, 48],
  frets: 12,
  neck: "linear-gradient(180deg, #6b3a22 0%, #351a0e 100%)",
  head: "paddle",
  body: "ruan",
  fret: "wood",
};
export const ERHU: StringTuning = {
  label: "二胡",
  open: [67, 60],
  frets: 12,
  neck: "linear-gradient(180deg, #3b1d14 0%, #1a0a07 100%)",
  head: "pegbox",
  body: "erhu",
  fret: "none",
};
export const VIOLIN: StringTuning = {
  label: "小提琴",
  open: [76, 69, 62, 55],
  frets: 12,
  neck: "linear-gradient(180deg, #1c1410 0%, #0b0705 100%)",
  head: "scroll",
  body: "violin",
  fret: "none",
};
export const BANJO: StringTuning = {
  label: "班卓琴",
  open: [67, 62, 59, 55, 50],
  frets: 12,
  neck: "linear-gradient(180deg, #6a4a2e 0%, #3a2616 100%)",
  head: "angled",
  body: "banjo",
};
export const MANDOLIN: StringTuning = {
  label: "曼陀林",
  open: [76, 69, 62, 55],
  frets: 12,
  neck: "linear-gradient(180deg, #c9a064 0%, #8a6330 100%)",
  ink: "rgba(40,22,8,0.75)",
  head: "small",
  body: "mandolin",
};
export const ELECTRIC_GUITAR: StringTuning = {
  label: "電吉他",
  open: [64, 59, 55, 50, 45, 40],
  frets: 12,
  neck: "linear-gradient(180deg, #232830 0%, #0f1217 100%)",
  head: "wedge",
  body: "eguitar",
};

// 畫面上的音高比真實貝斯高兩個八度（G D A E 對應 55 50 45 40 再加 12），發聲時再降回來
export const ELECTRIC_BASS: StringTuning = {
  label: "電貝斯",
  open: [67, 62, 57, 52],
  frets: 12,
  neck: "linear-gradient(180deg, #3a2410 0%, #1b0f06 100%)",
  head: "wedge",
  body: "ebass",
};

const SIDE_LAYERS = 8;
const SIDE_STEP = 1.5;

// 手機直立時整個畫面轉 90 度，往「上」疊的側面會出現在螢幕右側
function sideShade(k: number, base: string) {
  const alpha = 0.34 + (k / SIDE_LAYERS) * 0.4;
  return `linear-gradient(rgba(0,0,0,${alpha.toFixed(2)}), rgba(0,0,0,${alpha.toFixed(2)})), ${base}`;
}

const FRET_DOTS = [3, 5, 7, 9, 12];
const NECK_FACE = "linear-gradient(180deg, #5a3a22 0%, #3f2615 100%)";
const FRET_WIRE = "linear-gradient(90deg, #8f9aa8, #e6ebf0 50%, #8f9aa8)";
const FRET_WOOD = "linear-gradient(90deg, #7a5a30, #f0dcae 50%, #7a5a30)";

interface HeadSpec {
  wood: string;
  clip?: string;
  radius?: string;
  ring?: string;
  peg: string;
  size: number;
  /** 調弦軸沿著琴頭邊緣分布的起訖位置（百分比） */
  x0: number;
  x1: number;
  /** 琴頭上下超出指板的百分比 */
  inset: number;
  /** 全部排在同一側（電吉他） */
  inline?: boolean;
  /** 琴頭邊緣在 from 之後往下斜 drop 百分比 */
  edge?: { from: number; drop: number };
}

const SILVER = "linear-gradient(135deg, #f6f9fb, #8f9aa8)";
const BONE = "linear-gradient(135deg, #fff6df, #cdb88a)";
const EBONY = "linear-gradient(135deg, #4a3a30, #120a06)";

const HEADS: Record<HeadKind, HeadSpec> = {
  angled: { wood: "linear-gradient(180deg, #5a3a22, #2e1a0e)", clip: "polygon(6% 10%, 20% 0, 80% 0, 100% 6%, 100% 94%, 80% 100%, 20% 100%, 6% 90%)", peg: SILVER, size: 12, x0: 26, x1: 72, inset: 6 },
  small: { wood: "linear-gradient(180deg, #7a4e2a, #3e2512)", clip: "polygon(10% 12%, 24% 0, 82% 0, 100% 6%, 100% 94%, 82% 100%, 24% 100%, 10% 88%)", peg: SILVER, size: 10, x0: 32, x1: 70, inset: 4 },
  wedge: { wood: "linear-gradient(180deg, #e0bb82, #a9783c)", clip: "polygon(0 0, 100% 5.5%, 100% 94.5%, 0 100%)", peg: SILVER, size: 11, x0: 12, x1: 84, inset: 6, inline: true, edge: { from: 0, drop: 5.5 } },
  hook: { wood: "linear-gradient(180deg, #3a2014, #140805)", clip: "polygon(0 24%, 30% 0, 100% 5.5%, 100% 94.5%, 30% 100%, 0 76%)", peg: BONE, size: 15, x0: 44, x1: 84, inset: 8, edge: { from: 30, drop: 5.5 } },
  paddle: { wood: "linear-gradient(180deg, #4a2214, #1c0a05)", radius: "40% 4px 4px 40% / 28% 4px 4px 28%", ring: "inset 0 0 0 2px #c9a05a", peg: BONE, size: 14, x0: 38, x1: 82, inset: 9 },
  spade: { wood: "linear-gradient(180deg, #7a4a28, #3a1c0c)", clip: "polygon(0 50%, 22% 10%, 46% 0, 100% 5.5%, 100% 94.5%, 46% 100%, 22% 90%)", peg: BONE, size: 12, x0: 48, x1: 82, inset: 7, edge: { from: 46, drop: 5.5 } },
  short: { wood: "linear-gradient(180deg, #8a5a2a, #4a2c12)", radius: "36% 4px 4px 36% / 36% 4px 4px 36%", ring: "inset 0 0 0 2px #d9b36a", peg: BONE, size: 17, x0: 52, x1: 76, inset: 12 },
  scroll: { wood: "linear-gradient(180deg, #8e3f1e, #4a1c0a)", radius: "50% 6px 6px 50%", ring: "inset 0 0 0 3px rgba(255,200,130,0.4)", peg: EBONY, size: 10, x0: 52, x1: 80, inset: 6 },
  horse: { wood: "linear-gradient(180deg, #7a1c22, #3a080c)", radius: "46% 6px 6px 46%", ring: "inset 0 0 0 3px #d9a441", peg: BONE, size: 16, x0: 54, x1: 80, inset: 9 },
  pegbox: { wood: "linear-gradient(180deg, #3a1a10, #140805)", radius: "10px 4px 4px 10px", ring: "inset 0 0 0 2px #c9a05a", peg: BONE, size: 22, x0: 38, x1: 74, inset: 3 },
  bent: { wood: "linear-gradient(180deg, #d4a86a, #8a5c2a)", clip: "polygon(0 10%, 70% 0, 100% 6%, 100% 94%, 70% 100%, 0 90%)", peg: EBONY, size: 11, x0: 20, x1: 66, inset: 7 },
  bentDark: { wood: "linear-gradient(180deg, #5a2a14, #220c05)", clip: "polygon(0 8%, 70% 0, 100% 6%, 100% 94%, 70% 100%, 0 92%)", peg: BONE, size: 13, x0: 22, x1: 68, inset: 8 },
  thin: { wood: "linear-gradient(180deg, #2a1810, #0e0705)", radius: "3px", peg: BONE, size: 20, x0: 40, x1: 76, inset: 4 },
};

interface BodySpec {
  fill: string;
  grow: number;
  radius: string;
  clip?: string;
  rim?: string;
  bgSize?: string;
  hole?: "round" | "oval" | "two" | "f" | "rose";
  holeRing?: string;
  pickups?: number;
  bridge?: string;
}

const BODIES: Record<BodyKind, BodySpec> = {
  guitar: { fill: "linear-gradient(180deg, #e0b070, #a8742e)", grow: 50, radius: "0", clip: "polygon(0 20%, 12% 14%, 24% 8%, 34% 14%, 42% 22%, 52% 20%, 64% 8%, 80% 1%, 93% 6%, 100% 22%, 100% 78%, 93% 94%, 80% 99%, 64% 92%, 52% 80%, 42% 78%, 34% 86%, 24% 92%, 12% 86%, 0 80%)", rim: "#3a2212", hole: "round", holeRing: "#2a1608", bridge: "#2a1608" },
  ukulele: { fill: "linear-gradient(180deg, #d09a56, #8e5c24)", grow: 40, radius: "0", clip: "polygon(0 24%, 12% 16%, 26% 10%, 38% 16%, 46% 24%, 56% 22%, 68% 8%, 84% 2%, 95% 8%, 100% 24%, 100% 76%, 95% 92%, 84% 98%, 68% 92%, 56% 78%, 46% 76%, 38% 84%, 26% 90%, 12% 84%, 0 76%)", rim: "#3a2212", hole: "round", holeRing: "#2a1608", bridge: "#2a1608" },
  eguitar: { fill: "linear-gradient(180deg, #a21a2e, #4a0a14)", grow: 24, radius: "0", clip: "polygon(0 34%, 5% 20%, 14% 7%, 24% 0, 33% 5%, 39% 19%, 50% 17%, 66% 6%, 83% 3%, 95% 12%, 100% 30%, 100% 70%, 95% 88%, 83% 97%, 66% 94%, 50% 83%, 39% 81%, 33% 95%, 24% 100%, 14% 93%, 5% 80%, 0 66%)", pickups: 2, bridge: "#c9d0d6" },
  ebass: { fill: "linear-gradient(180deg, #1f4c7a, #0c2238)", grow: 20, radius: "0", clip: "polygon(0 36%, 5% 22%, 14% 8%, 24% 0, 33% 6%, 39% 20%, 50% 18%, 66% 8%, 83% 5%, 95% 14%, 100% 32%, 100% 68%, 95% 86%, 83% 95%, 66% 92%, 50% 82%, 39% 80%, 33% 94%, 24% 100%, 14% 92%, 5% 78%, 0 64%)", pickups: 2, bridge: "#c9d0d6" },
  yueqin: { fill: "linear-gradient(180deg, #c9904f, #85561f)", grow: 55, radius: "50%", rim: "#4a2c12", hole: "two" },
  ruan: { fill: "linear-gradient(180deg, #8a3a28, #3e140c)", grow: 45, radius: "50%", rim: "#d9b36a", hole: "rose", bridge: "#f0dcae" },
  liuqin: { fill: "linear-gradient(180deg, #a86a38, #5a2e14)", grow: 36, radius: "0", clip: "polygon(0 40%, 18% 32%, 42% 14%, 66% 4%, 86% 4%, 97% 16%, 100% 34%, 100% 66%, 97% 84%, 86% 96%, 66% 96%, 42% 86%, 18% 68%, 0 60%)", rim: "#3a1c0c", hole: "oval", holeRing: "#1a0c05", bridge: "#f0dcae" },
  pipa: { fill: "linear-gradient(180deg, #6a3220, #2e120a)", grow: 50, radius: "0", clip: "polygon(0 42%, 18% 34%, 40% 18%, 64% 5%, 82% 3%, 95% 12%, 100% 30%, 100% 70%, 95% 88%, 82% 97%, 64% 95%, 40% 82%, 18% 66%, 0 58%)", rim: "#c9a05a", hole: "two", bridge: "#f0dcae" },
  banjo: { fill: "radial-gradient(circle at 40% 45%, #fbf6e8, #e2d8bc)", grow: 30, radius: "6px 50% 50% 6px / 6px 50% 50% 6px", rim: "#9aa6b4", bridge: "#3a2412" },
  mandolin: { fill: "linear-gradient(180deg, #dcae66, #a07230)", grow: 44, radius: "0", clip: "polygon(0 38%, 16% 30%, 38% 14%, 62% 3%, 82% 1%, 95% 10%, 100% 28%, 100% 72%, 95% 90%, 82% 99%, 62% 97%, 38% 86%, 16% 70%, 0 62%)", rim: "#3a2212", hole: "oval", holeRing: "#2a1608", bridge: "#2a1608" },
  violin: { fill: "linear-gradient(180deg, #b0501e, #5a220a)", grow: 40, radius: "0", clip: "polygon(0 24%, 10% 14%, 22% 9%, 32% 14%, 38% 26%, 42% 34%, 55% 34%, 60% 22%, 70% 10%, 84% 3%, 95% 7%, 100% 22%, 100% 78%, 95% 93%, 84% 97%, 70% 90%, 60% 78%, 55% 66%, 42% 66%, 38% 74%, 32% 86%, 22% 91%, 10% 86%, 0 76%)", rim: "#2a1208", hole: "f", bridge: "#f0dcae" },
  erhu: {
    fill: "radial-gradient(#3a2e18 2px, transparent 2.6px), linear-gradient(180deg, #a28a58, #6e5a2e)",
    bgSize: "9px 9px, auto",
    grow: 38,
    radius: "6px",
    clip: "polygon(0 22%, 40% 0, 100% 0, 100% 100%, 40% 100%, 0 78%)",
    rim: "#2a1208",
  },
  shamisen: { fill: "linear-gradient(180deg, #efe6cf, #cfc2a0)", grow: 40, radius: "4px", rim: "#2a1810", bridge: "#3a2412" },
  morin: { fill: "linear-gradient(180deg, #8a421e, #4a1e0c)", grow: 36, radius: "4px", clip: "polygon(0 24%, 100% 0, 100% 100%, 0 76%)", rim: "#d9a441" },
  sitar: { fill: "repeating-linear-gradient(90deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 10px), linear-gradient(180deg, #d08a30, #7a4410)", grow: 22, radius: "6px 50% 50% 6px / 6px 50% 50% 6px", rim: "#2a1208", bridge: "#f0dcae" },
  oud: { fill: "linear-gradient(180deg, #d4a86a, #8a5c2a)", grow: 50, radius: "0", clip: "polygon(0 36%, 14% 28%, 34% 12%, 58% 3%, 80% 2%, 95% 10%, 100% 28%, 100% 72%, 95% 90%, 80% 98%, 58% 97%, 34% 88%, 14% 72%, 0 64%)", rim: "#3a2212", hole: "rose", holeRing: "#3a2212", bridge: "#2a1608" },
};

// 琴身佔整支樂器寬度的百分比，音箱要夠大才看得出是什麼樂器
const BODY_W: Record<BodyKind, number> = {
  guitar: 30,
  ukulele: 25,
  eguitar: 26,
  ebass: 24,
  yueqin: 26,
  ruan: 26,
  liuqin: 22,
  pipa: 26,
  banjo: 24,
  mandolin: 22,
  violin: 24,
  erhu: 17,
  shamisen: 22,
  morin: 24,
  sitar: 24,
  oud: 30,
};

function Headstock({ tuning }: { tuning: StringTuning }) {
  const spec = HEADS[tuning.head ?? "angled"];
  const n = tuning.open.length;
  const topCount = spec.inline ? n : Math.ceil(n / 2);
  const pegW = spec.size * 1.1;
  const pegH = spec.size * 0.55;
  const nutInset = (spec.inset / (100 + 2 * spec.inset)) * 100;
  return (
    <div aria-hidden className="pointer-events-none relative h-full w-12 flex-none sm:w-16">
      <div className="absolute inset-x-0" style={{ top: `-${spec.inset}%`, bottom: `-${spec.inset}%` }}>
        {Array.from({ length: SIDE_LAYERS }, (_, i) => {
          const k = SIDE_LAYERS - i;
          return <div key={`side-${k}`} className="absolute inset-0" style={{ background: sideShade(k, spec.wood), clipPath: spec.clip, borderRadius: spec.radius, transform: `translateY(${-k * SIDE_STEP}px)` }} />;
        })}
        <div className="absolute inset-0" style={{ background: spec.wood, clipPath: spec.clip, borderRadius: spec.radius, boxShadow: spec.ring }} />
        {tuning.open.map((_, s) => {
          const onTop = spec.inline || s < topCount;
          const idx = onTop ? s : s - topCount;
          const cnt = onTop ? topCount : n - topCount;
          const x = cnt > 1 ? spec.x0 + (idx * (spec.x1 - spec.x0)) / (cnt - 1) : (spec.x0 + spec.x1) / 2;
          const drop = spec.edge ? spec.edge.drop * Math.min(1, Math.max(0, (x - spec.edge.from) / (100 - spec.edge.from))) : 0;
          const style: CSSProperties = {
            left: `${x}%`,
            [onTop ? "top" : "bottom"]: `calc(${drop}% - ${pegH * 0.55}px)`,
            width: pegW,
            height: pegH,
            background: spec.peg,
            transform: "translateX(-50%)",
            borderRadius: 3,
            boxShadow: "0 1px 2px rgba(0,0,0,0.65)",
          };
          return <span key={s} className="absolute" style={style} />;
        })}
        <span className="absolute right-0 w-1 rounded-sm" style={{ top: `${nutInset}%`, bottom: `${nutInset}%`, background: BONE }} />
      </div>
    </div>
  );
}

function Holes({ spec }: { spec: BodySpec }): ReactNode {
  const ring = spec.holeRing ?? "#1a0c05";
  if (spec.hole === "round") {
    return <span className="absolute top-1/2 size-12 -translate-y-1/2 rounded-full" style={{ left: "34%", background: "#0c0603", boxShadow: `0 0 0 3px ${ring}, 0 0 0 5px rgba(255,230,190,0.35)` }} />;
  }
  if (spec.hole === "oval") {
    return <span className="absolute top-1/2 h-6 w-12 -translate-y-1/2 rounded-[50%]" style={{ left: "32%", background: "#0c0603", boxShadow: `0 0 0 2px ${ring}` }} />;
  }
  if (spec.hole === "two") {
    return (
      <>
        <span className="absolute size-2.5 rounded-full" style={{ left: "40%", top: "36%", background: "#0c0603", boxShadow: "0 0 0 2px rgba(255,220,160,0.5)" }} />
        <span className="absolute size-2.5 rounded-full" style={{ left: "40%", bottom: "36%", background: "#0c0603", boxShadow: "0 0 0 2px rgba(255,220,160,0.5)" }} />
      </>
    );
  }
  if (spec.hole === "f") {
    return (
      <>
        <span className="absolute h-7 w-[3px] rounded-full" style={{ left: "46%", top: "28%", background: "#0c0603", transform: "rotate(14deg)" }} />
        <span className="absolute h-7 w-[3px] rounded-full" style={{ left: "46%", bottom: "28%", background: "#0c0603", transform: "rotate(-14deg)" }} />
      </>
    );
  }
  if (spec.hole === "rose") {
    return (
      <span className="absolute top-1/2 flex size-14 -translate-y-1/2 items-center justify-center rounded-full" style={{ left: "30%", background: "radial-gradient(circle, #0c0603 0 38%, #d9b36a 42% 56%, #3a1a0c 60%)", boxShadow: "0 0 0 2px #3a1a0c" }}>
        <span className="size-2 rounded-full" style={{ background: "#0c0603" }} />
      </span>
    );
  }
  return null;
}

const PIN = "radial-gradient(circle at 35% 30%, #fff6df, #8a6a3a)";
const KNOB = "radial-gradient(circle at 35% 30%, #fafcfd, #4a525a)";
const TORTOISE = "linear-gradient(135deg, #7a3a14, #1c0a04 60%, #a8581e)";
const EBONY_PLATE = "linear-gradient(90deg, #3a2a20, #0a0504)";
const SILVER_PLATE = "linear-gradient(90deg, #f4f6f8, #7e8791)";

function Pins({ n, left, color = PIN }: { n: number; left: string; color?: string }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className="absolute size-1.5 rounded-full" style={{ left, top: `${32 + (k * 36) / (n - 1)}%`, background: color, boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
      ))}
    </>
  );
}

function Decor({ kind }: { kind: BodyKind }): ReactNode {
  switch (kind) {
    case "guitar":
      return (
        <>
          <span className="absolute left-[46%] top-[8%] h-[24%] w-[22%] rounded-full" style={{ background: TORTOISE }} />
          <Pins n={6} left="76%" />
        </>
      );
    case "ukulele":
      return <Pins n={4} left="76%" />;
    case "eguitar":
    case "ebass":
      return (
        <>
          <span className="absolute left-[74%] top-[12%] size-2.5 rounded-full" style={{ background: KNOB, boxShadow: "0 1px 2px rgba(0,0,0,0.7)" }} />
          <span className="absolute bottom-[12%] left-[74%] size-2.5 rounded-full" style={{ background: KNOB, boxShadow: "0 1px 2px rgba(0,0,0,0.7)" }} />
          <span className="absolute bottom-[26%] left-[48%] h-[14%] w-4 rounded-sm" style={{ background: "linear-gradient(135deg, #f8f4ea, #bdb59a)" }} />
        </>
      );
    case "yueqin":
      return (
        <>
          <span className="absolute left-[64%] top-[32%] h-[36%] w-2 rounded-sm" style={{ background: EBONY_PLATE }} />
          <Pins n={2} left="68%" />
        </>
      );
    case "ruan":
    case "liuqin":
      return (
        <>
          <span className="absolute left-[70%] top-[28%] h-[44%] w-2.5 rounded-sm" style={{ background: EBONY_PLATE }} />
          <Pins n={4} left="74%" />
        </>
      );
    case "pipa":
      return (
        <>
          <span className="absolute right-0 top-[28%] h-[44%] w-3 rounded-sm" style={{ background: "linear-gradient(90deg, #4a2a18, #12090a)" }} />
          <Pins n={4} left="calc(100% - 9px)" />
        </>
      );
    case "banjo":
      return (
        <>
          <span className="absolute inset-[2%] rounded-full" style={{ background: "conic-gradient(from 200deg, #f4f6f8, #7e8791, #e8ecef, #5a636c, #f4f6f8)", WebkitMask: "radial-gradient(circle, transparent 78%, #000 80%)", mask: "radial-gradient(circle, transparent 78%, #000 80%)" }} />
          <span className="absolute inset-[7%] rounded-full border-[3px] border-dotted" style={{ borderColor: "#aab2ba" }} />
          <span className="absolute inset-[16%] rounded-full" style={{ boxShadow: "inset 0 2px 6px rgba(0,0,0,0.25), inset 0 -2px 4px rgba(255,255,255,0.5)" }} />
          <span className="absolute left-[60%] top-[30%] h-[40%] w-[3px] rounded-sm" style={{ background: "#3a2412", boxShadow: "0 0 3px rgba(0,0,0,0.5)" }} />
          <span className="absolute bottom-[34%] right-0 h-[32%] w-2 rounded-sm" style={{ background: SILVER_PLATE, boxShadow: "0 1px 3px rgba(0,0,0,0.6)" }} />
        </>
      );
    case "mandolin":
      return (
        <>
          <span className="absolute left-[56%] top-[10%] h-[22%] w-[20%] rounded-full" style={{ background: TORTOISE }} />
          <span className="absolute right-1 top-[28%] h-[44%] w-3 rounded-sm" style={{ background: SILVER_PLATE, boxShadow: "0 1px 3px rgba(0,0,0,0.6)" }} />
        </>
      );
    case "violin":
      return (
        <>
          <span className="absolute right-2 top-[6%] h-[22%] w-5 rounded-full" style={{ background: EBONY_PLATE }} />
          <span className="absolute right-0 top-[34%] h-[32%] w-3 rounded-sm" style={{ background: "linear-gradient(90deg, #2a2018, #050302)" }} />
          <Pins n={4} left="calc(100% - 10px)" color={SILVER_PLATE} />
        </>
      );
    case "erhu":
      return (
        <>
          <span className="absolute left-[16%] top-[40%] h-[20%] w-1.5 rounded-sm" style={{ background: "linear-gradient(90deg, #f0dcae, #b08a4a)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          <span className="absolute left-[10%] top-[38%] h-[24%] w-1" style={{ background: "#6a1410" }} />
        </>
      );
    case "shamisen":
      return (
        <>
          <span className="absolute left-[30%] inset-y-[24%] w-[26%] rounded-sm" style={{ background: "rgba(70, 44, 24, 0.35)" }} />
          <span className="absolute left-[48%] top-[26%] h-[48%] w-2" style={{ background: "linear-gradient(90deg, #fff6df, #cdb88a)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          <span className="absolute right-0 top-[46%] h-[2px] w-4" style={{ background: "#b0241c" }} />
          <span className="absolute right-0 top-[52%] h-[2px] w-4" style={{ background: "#b0241c" }} />
        </>
      );
    case "morin":
      return (
        <>
          <span className="absolute left-[34%] top-[14%] h-6 w-[3px] rounded-full" style={{ background: "#0c0603", transform: "rotate(12deg)" }} />
          <span className="absolute bottom-[14%] left-[34%] h-6 w-[3px] rounded-full" style={{ background: "#0c0603", transform: "rotate(-12deg)" }} />
          <span className="absolute left-[52%] top-[30%] h-[40%] w-1.5 rounded-sm" style={{ background: "linear-gradient(90deg, #f0dcae, #b08a4a)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          <span className="absolute right-0 top-[36%] h-[28%] w-2 rounded-sm" style={{ background: "linear-gradient(90deg, #f6dc7a, #8a6a1a)" }} />
        </>
      );
    case "sitar":
      return (
        <>
          <span className="absolute left-[22%] inset-y-[26%] w-8 rounded-full border-2" style={{ borderColor: "rgba(240,220,174,0.7)" }} />
          <span className="absolute left-[78%] top-[34%] h-[32%] w-1.5 rounded-sm" style={{ background: SILVER_PLATE }} />
        </>
      );
    case "oud":
      return (
        <>
          <span className="absolute left-[58%] top-[10%] h-[22%] w-[20%] rounded-full" style={{ background: TORTOISE }} />
          <Pins n={5} left="76%" />
        </>
      );
    default:
      return null;
  }
}

function Body({ tuning }: { tuning: StringTuning }) {
  const spec = BODIES[tuning.body ?? "guitar"];
  return (
    <div aria-hidden className="pointer-events-none relative h-full flex-none" style={{ width: `${BODY_W[tuning.body ?? "guitar"]}%` }}>
      {Array.from({ length: SIDE_LAYERS }, (_, i) => {
        const k = SIDE_LAYERS - i;
        return (
          <div
            key={`side-${k}`}
            className="absolute"
            style={{
              top: `-${spec.grow}%`,
              bottom: `-${spec.grow}%`,
              left: -6,
              right: 0,
              background: sideShade(k, spec.fill),
              backgroundSize: spec.bgSize ? `auto, ${spec.bgSize}` : undefined,
              borderRadius: spec.radius,
              clipPath: spec.clip,
              transform: `translateY(${-k * SIDE_STEP}px)`,
            }}
          />
        );
      })}
      <div
        className="absolute"
        style={{
          top: `-${spec.grow}%`,
          bottom: `-${spec.grow}%`,
          left: -6,
          right: 0,
          background: spec.fill,
          backgroundSize: spec.bgSize,
          borderRadius: spec.radius,
          clipPath: spec.clip,
          boxShadow: `${spec.rim ? `inset 0 0 0 4px ${spec.rim}, ` : ""}inset 0 7px 10px rgba(255,255,255,0.24), inset 0 -16px 24px rgba(0,0,0,0.42), inset 0 0 18px rgba(0,0,0,0.3)`,
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius: "inherit",
            background: "radial-gradient(ellipse 70% 40% at 32% 16%, rgba(255,255,255,0.42), transparent 70%), linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.3))",
          }}
        />
        <Holes spec={spec} />
        <Decor kind={tuning.body ?? "guitar"} />
        {spec.pickups &&
          Array.from({ length: spec.pickups }, (_, k) => (
            <span key={k} className="absolute top-[30%] h-[40%] w-2 rounded-sm" style={{ left: `${26 + k * 22}%`, background: "linear-gradient(90deg, #e8edf2, #7a838c)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
          ))}
        {spec.bridge && <span className="absolute top-[34%] h-[32%] w-1.5 rounded-sm" style={{ left: "64%", background: spec.bridge, boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />}
      </div>
    </div>
  );
}

interface Props {
  tuning: StringTuning;
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function StringBoard({ tuning, targetMidi, onPress, onSound }: Props) {
  const columns = tuning.frets + 1;
  const wood = tuning.fret === "wood";
  const fretless = tuning.fret === "none";
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = tuning.open[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label={tuning.label} className="mx-auto flex h-full w-full items-center" style={{ filter: "drop-shadow(0 14px 10px rgba(0, 0, 0, 0.45))" }}>
      <div className="flex w-full items-stretch" style={{ height: `min(100%, ${tuning.open.length * 3.25}rem)` }}>
        <Headstock tuning={tuning} />
        <div className="relative z-10 h-full min-w-0 flex-1">
          {Array.from({ length: SIDE_LAYERS }, (_, i) => {
            const k = SIDE_LAYERS - i;
            return <div key={`side-${k}`} aria-hidden className="pointer-events-none absolute inset-0 rounded-sm" style={{ background: sideShade(k, tuning.neck ?? NECK_FACE), transform: `translateY(${-k * SIDE_STEP}px)` }} />;
          })}
          <div aria-hidden className="absolute inset-0 rounded-sm" style={{ background: tuning.neck ?? NECK_FACE, boxShadow: "inset 0 2px 0 rgba(255,225,190,0.25), inset 0 -6px 14px rgba(0,0,0,0.5)" }} />
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-sm" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.04) 30%, transparent 55%, rgba(0,0,0,0.38) 100%)" }} />
          <div
            role="grid"
            aria-label={`${tuning.label}指板，點格子彈出該弦該格的音，手指橫向滑過可連奏`}
            className="absolute inset-0 grid"
            style={{ gridTemplateColumns: `1.6fr repeat(${tuning.frets}, 1fr)`, gridTemplateRows: `repeat(${tuning.open.length}, 1fr)`, touchAction: "none" }}
            {...bind}
          >
            {tuning.open.flatMap((open, s) =>
              Array.from({ length: columns }, (_, f) => {
                const midi = open + f;
                const id = `${s}-${f}`;
                const lit = active.includes(id);
                const label = degreeLabel(midi);
                return (
                  <div key={id} className="relative">
                    <button
                      type="button"
                      data-pad={id}
                      aria-label={`第${s + 1}弦 第${f}格 ${label ?? ""}`}
                      onContextMenu={(e) => e.preventDefault()}
                      onKeyDown={keyboard(id)}
                      className="absolute inset-0 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      style={{ touchAction: "none", background: lit ? "rgba(255,225,140,0.5)" : "transparent" }}
                    />
                    {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute inset-1 rounded-full ring-2 ring-primary" />}
                    {label && (
                      <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-xs font-semibold" style={{ color: lit ? "#fff0b8" : (tuning.ink ?? "rgba(255,240,215,0.55)") }}>
                        {label}
                      </span>
                    )}
                  </div>
                );
              }),
            )}
          </div>

          {tuning.open.map((_, s) => (
            <div
              key={s}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 rounded-full"
              style={{
                top: `${((s + 0.5) / tuning.open.length) * 100}%`,
                height: 1 + (s * 2) / tuning.open.length + (tuning.open.length > 4 ? 1 : 0),
                background: s > tuning.open.length - 3 ? "linear-gradient(180deg, #d9b26a, #8a6a2a)" : "linear-gradient(180deg, #f2f6fa, #8f9aa8)",
                boxShadow: "0 1px 2px rgba(0,0,0,0.6)",
              }}
            />
          ))}
          {(fretless ? [] : Array.from({ length: columns }, (_, f) => f)).map((f) => {
            const left = ((f === 0 ? 1.6 : 1.6 + f) / (1.6 + tuning.frets)) * 100;
            return (
              <div
                key={f}
                aria-hidden
                className="pointer-events-none absolute inset-y-0"
                style={{ left: `${left}%`, width: wood ? 5 : 3, background: wood ? FRET_WOOD : FRET_WIRE, boxShadow: wood ? "2px 0 3px rgba(0,0,0,0.45)" : undefined }}
              />
            );
          })}
          {(fretless ? [] : FRET_DOTS).filter((f) => f <= tuning.frets).map((f) => (
            <div
              key={f}
              aria-hidden
              className="pointer-events-none absolute size-2 -translate-x-1/2 rounded-full"
              style={{ left: `${((1.6 + f - 0.5) / (1.6 + tuning.frets)) * 100}%`, bottom: 4, background: "rgba(255,240,215,0.6)" }}
            />
          ))}
        </div>
        <Body tuning={tuning} />
      </div>
    </section>
  );
}
