"use client";

import type { CSSProperties } from "react";
import { degreeLabel, usePadSurface } from "./use-pad-surface";

// 由上到下：離嘴最近的孔最後才打開，所以最上面是高音 1，最下面是中音 1
const NOTES = [72, 71, 69, 67, 65, 64, 62, 60];

export type WindVariant = "dizi" | "xiao" | "suona" | "sax" | "flute" | "clarinet";

type HoleStyle = "pad" | "bore" | "cup";
type Cap = "mouth" | "dizi" | "xiao" | "flute" | "suona" | "sax" | "clarinet";

interface Skin {
  name: string;
  body: string;
  key: string;
  keyHit: string;
  label: string;
  width: string;
  bell: boolean;
  mouth: string;
  hole: HoleStyle;
  /** 按孔的直徑（像素），縮小後整支樂器才放得進一頁 */
  holePx: number;
  cap: Cap;
  /** 最低音孔以下還有多長的管身（像素），往下捲才看得到 */
  lowerPx: number;
  /** 竹節或銀環的位置（百分比），沒有就不畫 */
  nodes?: { at: number[]; color: string };
  /** 兩端纏線 */
  binding?: string;
  tassel?: boolean;
}

const HIT = "radial-gradient(circle at 40% 35%, #fff4c4 0%, #f0c860 100%)";

const SKINS: Record<WindVariant, Skin> = {
  dizi: {
    name: "笛子",
    body: "linear-gradient(90deg, #4f5c1c 0%, #aeb044 32%, #dedb84 50%, #aeb044 68%, #4f5c1c 100%)",
    key: "radial-gradient(circle at 50% 42%, #120c02 0 54%, #6a5a1c 62%, #3a300c 100%)",
    keyHit: HIT,
    label: "rgba(255,246,210,0.95)",
    width: "w-12",
    bell: false,
    mouth: "#3f4a14",
    hole: "bore",
    holePx: 30,
    cap: "dizi",
    lowerPx: 260,
    nodes: { at: [22, 62, 78, 92], color: "#4a3a0e" },
    binding: "repeating-linear-gradient(180deg, #b0241c 0 3px, #5a0e0a 3px 5px)",
  },
  xiao: {
    name: "簫",
    body: "linear-gradient(90deg, #2a1520 0%, #5e3446 32%, #82505f 50%, #5e3446 68%, #2a1520 100%)",
    key: "radial-gradient(circle at 50% 42%, #0a0306 0 52%, #c9a063 60%, #3a1a24 100%)",
    keyHit: HIT,
    label: "rgba(255,226,236,0.95)",
    width: "w-10",
    bell: false,
    mouth: "#5e3446",
    hole: "bore",
    holePx: 28,
    cap: "xiao",
    lowerPx: 340,
    nodes: { at: [12, 28, 48, 62, 74, 86], color: "#d9b25a" },
    tassel: true,
  },
  suona: {
    name: "嗩吶",
    body: "linear-gradient(90deg, #4a1f0e 0%, #9c4a22 35%, #c46a38 50%, #9c4a22 65%, #4a1f0e 100%)",
    key: "radial-gradient(circle at 40% 35%, #2a1008 0%, #0c0402 100%)",
    keyHit: HIT,
    label: "rgba(255,230,210,0.9)",
    width: "w-14",
    bell: true,
    mouth: "#b8872e",
    hole: "pad",
    holePx: 32,
    cap: "suona",
    lowerPx: 180,
  },
  sax: {
    name: "薩克斯風",
    body: "linear-gradient(90deg, #8a6a14 0%, #e6c04a 35%, #fff0a0 50%, #e6c04a 65%, #8a6a14 100%)",
    key: "radial-gradient(circle at 40% 35%, #b0b8c0 0%, #5a626a 100%)",
    keyHit: HIT,
    label: "rgba(30,22,6,0.9)",
    width: "w-16",
    bell: true,
    mouth: "#2a2a2a",
    hole: "pad",
    holePx: 34,
    cap: "sax",
    lowerPx: 150,
  },
  flute: {
    name: "長笛",
    body: "linear-gradient(90deg, #7e8791 0%, #dfe5ea 35%, #ffffff 50%, #dfe5ea 65%, #7e8791 100%)",
    key: "radial-gradient(circle at 38% 32%, #ffffff 0%, #c9d0d6 45%, #7e8791 100%)",
    keyHit: HIT,
    label: "rgba(20,24,28,0.9)",
    width: "w-11",
    bell: false,
    mouth: "#9aa3ac",
    hole: "cup",
    holePx: 30,
    cap: "flute",
    lowerPx: 210,
    nodes: { at: [18, 46, 70, 88], color: "#8a939c" },
  },
  clarinet: {
    name: "單簧管",
    body: "linear-gradient(90deg, #050505 0%, #2a2a2e 35%, #3e3e44 50%, #2a2a2e 65%, #050505 100%)",
    key: "radial-gradient(circle at 40% 35%, #c9d0d6 0%, #6a727a 100%)",
    keyHit: HIT,
    label: "rgba(20,24,28,0.9)",
    width: "w-14",
    bell: true,
    mouth: "#1a1a1a",
    hole: "pad",
    holePx: 32,
    cap: "clarinet",
    lowerPx: 220,
    nodes: { at: [14, 42, 68, 90], color: "#c9d0d6" },
  },
};

function Cap({ skin }: { skin: Skin }) {
  if (skin.cap === "xiao") {
    return <div aria-hidden className="h-9 w-12" style={{ background: skin.body, clipPath: "polygon(0 0, 28% 0, 50% 78%, 72% 0, 100% 0, 100% 100%, 0 100%)", boxShadow: "inset 0 0 8px rgba(0,0,0,0.5)" }} />;
  }
  if (skin.cap === "dizi") {
    return <div aria-hidden className="h-4 w-14 rounded-t-full" style={{ background: skin.mouth, boxShadow: "inset 0 -3px 4px rgba(0,0,0,0.5)" }} />;
  }
  if (skin.cap === "flute") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <div className="h-3 w-12 rounded-t-full" style={{ background: skin.mouth, boxShadow: "inset 0 -2px 3px rgba(0,0,0,0.4)" }} />
        <div className="-mt-px flex h-7 w-[3.25rem] items-center justify-center rounded-[50%]" style={{ background: "linear-gradient(180deg, #f6f8fa, #9aa3ac)", boxShadow: "0 2px 3px rgba(0,0,0,0.5), inset 0 0 0 2px #7e8791" }}>
          <span className="h-3 w-6 rounded-[50%]" style={{ background: "radial-gradient(ellipse at 50% 40%, #1a1d20, #3a4046)", boxShadow: "inset 0 2px 3px rgba(0,0,0,0.8)" }} />
        </div>
      </div>
    );
  }
  if (skin.cap === "suona") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <span className="h-7 w-2.5 rounded-t-full" style={{ background: "linear-gradient(90deg, #8a6a2a, #f2e2a8, #8a6a2a)", boxShadow: "inset 0 2px 2px rgba(0,0,0,0.5)" }} />
        <span className="-mt-1 h-3.5 w-20 rounded-[50%]" style={{ background: "linear-gradient(180deg, #fff0a0, #b8872e 60%, #6a4a10)", boxShadow: "0 2px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.6)" }} />
        <span className="-mt-1 h-7 w-5" style={{ background: "linear-gradient(90deg, #6a4a10, #f6dc7a 50%, #6a4a10)" }} />
        <span className="-mt-px h-2 w-8 rounded-sm" style={{ background: "linear-gradient(180deg, #fff0a0, #8a6a1a)" }} />
      </div>
    );
  }
  if (skin.cap === "sax") {
    return (
      <svg aria-hidden className="block overflow-visible" width="112" height="72" viewBox="0 0 112 72">
        <defs>
          <linearGradient id="sax-neck" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff0a0" />
            <stop offset="0.5" stopColor="#e6c04a" />
            <stop offset="1" stopColor="#8a6a14" />
          </linearGradient>
        </defs>
        <path d="M30 24 C 50 14, 56 30, 56 72" fill="none" stroke="#6a4a10" strokeWidth="19" strokeLinecap="butt" />
        <path d="M30 24 C 50 14, 56 30, 56 72" fill="none" stroke="url(#sax-neck)" strokeWidth="15" strokeLinecap="butt" />
        <path d="M30 24 C 50 14, 56 30, 56 72" fill="none" stroke="#fff8d0" strokeWidth="3" strokeOpacity="0.7" transform="translate(-2 -2)" />
        <g transform="rotate(-24 20 18)">
          <rect x="2" y="12" width="32" height="12" rx="4" fill="#161616" />
          <rect x="4" y="13" width="26" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.28" />
          <rect x="26" y="10" width="8" height="16" rx="2" fill="#c9d0d6" stroke="#5a626a" strokeWidth="1.5" />
        </g>
        <circle cx="49" cy="26" r="4.5" fill="#c9d0d6" stroke="#5a626a" strokeWidth="1.5" />
      </svg>
    );
  }
  if (skin.cap === "clarinet") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <span className="h-10 w-7" style={{ background: "linear-gradient(90deg, #050505, #3a3a3e 50%, #050505)", clipPath: "polygon(28% 0, 72% 0, 100% 100%, 0 100%)" }} />
        <span className="-mt-3 h-3 w-7 rounded-sm" style={{ background: "linear-gradient(180deg, #eef1f3, #7e8791)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }} />
        <span className="h-3 w-14 rounded-t-sm" style={{ background: "linear-gradient(90deg, #050505, #3e3e44 50%, #050505)" }} />
        <span className="-mt-px h-1.5 w-[3.75rem]" style={{ background: "linear-gradient(180deg, #f4f6f8, #7e8791)" }} />
        <span className="h-4 w-16" style={{ background: "linear-gradient(90deg, #050505, #3e3e44 50%, #050505)" }} />
        <span className="h-1.5 w-[4.25rem]" style={{ background: "linear-gradient(180deg, #f4f6f8, #7e8791)" }} />
      </div>
    );
  }
  return <div aria-hidden className="h-5 w-8 rounded-t-md" style={{ background: skin.mouth, boxShadow: "inset 0 -3px 4px rgba(0,0,0,0.5)" }} />;
}

function Ring({ w, gold = false }: { w: string; gold?: boolean }) {
  return <span aria-hidden className={`block h-1.5 ${w}`} style={{ background: gold ? "linear-gradient(180deg, #fff0a0, #8a6a1a)" : "linear-gradient(180deg, #f4f6f8, #7e8791)", boxShadow: "0 1px 2px rgba(0,0,0,0.5)" }} />;
}

function Tassel({ color = "#b0241c", dark = "#7a0e0a", count = 5 }: { color?: string; dark?: string; count?: number }) {
  return (
    <div aria-hidden className="flex flex-col items-center">
      <span className="h-3 w-px bg-foreground/40" />
      <span className="size-3 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, ${color}, ${dark})` }} />
      <span className="flex gap-0.5">
        {Array.from({ length: count }).map((_, k) => (
          <span key={k} className="w-[3px] rounded-b-full" style={{ height: 28 + (k % 2) * 6, background: `linear-gradient(180deg, ${color}, ${dark})` }} />
        ))}
      </span>
    </div>
  );
}

function Tail({ variant, skin }: { variant: WindVariant; skin: Skin }) {
  if (variant === "xiao") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <span className="block h-2 w-14 rounded-sm" style={{ background: "linear-gradient(180deg, #f3d98a, #8a6a24)", boxShadow: "0 1px 2px rgba(0,0,0,0.5)" }} />
        <div
          className="relative h-28 w-24 rounded-b-[48%] rounded-t-md"
          style={{ background: "radial-gradient(ellipse at 50% 30%, #8a5a3a 0%, #5a3320 60%, #2e170c 100%)", boxShadow: "inset 0 -6px 10px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.15)" }}
        >
          <span className="absolute inset-x-3 top-3 h-px bg-black/45" />
          <span className="absolute inset-x-2 top-5 h-px bg-black/35" />
          <span className="absolute bottom-2 left-3 size-1.5 rounded-full bg-black/55" />
          <span className="absolute bottom-3 left-[2.1rem] size-1.5 rounded-full bg-black/55" />
          <span className="absolute bottom-2 right-3 size-1.5 rounded-full bg-black/55" />
          <span className="absolute left-1/2 top-6 size-2.5 -translate-x-1/2 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff4c4, #8a6a1a)", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }} />
        </div>
        <Tassel />
      </div>
    );
  }
  if (variant === "dizi") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <div className="relative h-9 w-12" style={{ background: skin.body, boxShadow: "inset 0 0 6px rgba(0,0,0,0.45)" }}>
          <span className="absolute left-2.5 top-2 size-2 rounded-full" style={{ background: "#120c02", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.8)" }} />
          <span className="absolute right-2.5 top-2 size-2 rounded-full" style={{ background: "#120c02", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.8)" }} />
          <span className="absolute left-2.5 top-5 size-2 rounded-full" style={{ background: "#120c02", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.8)" }} />
          <span className="absolute right-2.5 top-5 size-2 rounded-full" style={{ background: "#120c02", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.8)" }} />
          <span className="absolute inset-x-0 bottom-0 h-2" style={{ background: skin.binding }} />
        </div>
        <span className="block h-2 w-10 rounded-b-md" style={{ background: "linear-gradient(180deg, #3f4a14, #1d2208)" }} />
        <Tassel color="#e0302a" dark="#8a1410" count={6} />
      </div>
    );
  }
  if (variant === "flute") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <Ring w="w-[3.75rem]" />
        <div className="relative h-14 w-14" style={{ background: skin.body, boxShadow: "inset 0 0 8px rgba(0,0,0,0.3)" }}>
          <span className="absolute inset-y-2 right-1.5 w-[3px] rounded-full" style={{ background: "linear-gradient(90deg, #9aa3ac, #f4f6f8, #7e8791)" }} />
          <span className="absolute left-1.5 top-2 h-4 w-8 rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, #ffffff, #c9d0d6 50%, #7e8791)", boxShadow: "0 2px 3px rgba(0,0,0,0.45), 0 0 0 2px #aab3bd" }} />
          <span className="absolute bottom-3 left-1.5 h-3 w-7 rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, #ffffff, #c9d0d6 50%, #7e8791)", boxShadow: "0 2px 3px rgba(0,0,0,0.45)" }} />
        </div>
        <Ring w="w-[3.75rem]" />
        <span className="block h-3 w-12 rounded-b-md" style={{ background: skin.body, boxShadow: "inset 0 -2px 3px rgba(0,0,0,0.3)" }} />
      </div>
    );
  }
  if (variant === "suona") {
    return (
      <div aria-hidden className="flex flex-col items-center">
        <Ring w="w-24" gold />
        <div className="h-24 w-44" style={{ background: "linear-gradient(90deg, #6a4a10, #fff0a0 28%, #f2cf62 52%, #8a6a1a 82%, #4a3208)", clipPath: "polygon(22% 0, 78% 0, 100% 100%, 0 100%)", boxShadow: "inset 0 0 12px rgba(0,0,0,0.35)" }} />
        <span className="-mt-3 block h-6 w-44 rounded-[50%]" style={{ background: "linear-gradient(180deg, #fff0a0, #8a6a1a)", boxShadow: "0 3px 4px rgba(0,0,0,0.5)" }}>
          <span className="mx-auto mt-1.5 block h-3 w-36 rounded-[50%]" style={{ background: "radial-gradient(ellipse at 50% 30%, #2a1008, #0a0402)", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.9)" }} />
        </span>
      </div>
    );
  }
  if (variant === "sax") {
    return (
      <div aria-hidden className="relative h-[13.75rem] w-16">
        <svg className="absolute left-0 top-0 overflow-visible" width="190" height="220" viewBox="0 0 190 220">
          <defs>
            <linearGradient id="sax-bell" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#8a6a14" />
              <stop offset="0.5" stopColor="#fff0a0" />
              <stop offset="1" stopColor="#8a6a14" />
            </linearGradient>
          </defs>
          <path d="M32 0 V112 A58 58 0 0 0 148 112 V70" fill="none" stroke="#8a6a14" strokeWidth="62" />
          <path d="M32 0 V112 A58 58 0 0 0 148 112 V70" fill="none" stroke="#e6c04a" strokeWidth="46" />
          <path d="M32 0 V112 A58 58 0 0 0 148 112 V70" fill="none" stroke="#fff0a0" strokeWidth="10" strokeOpacity="0.7" />
          <polygon points="118,72 178,72 190,18 106,18" fill="url(#sax-bell)" />
          <ellipse cx="148" cy="18" rx="42" ry="9" fill="#e6c04a" />
          <ellipse cx="148" cy="19" rx="34" ry="6" fill="#2a1a04" />
          <circle cx="148" cy="100" r="7" fill="#c9d0d6" stroke="#5a626a" strokeWidth="2" />
          <circle cx="148" cy="124" r="7" fill="#c9d0d6" stroke="#5a626a" strokeWidth="2" />
        </svg>
      </div>
    );
  }
  return (
    <div aria-hidden className="flex flex-col items-center">
      <Ring w="w-[5.25rem]" />
      <div className="h-20 w-32" style={{ background: skin.body, clipPath: "polygon(16% 0, 84% 0, 100% 100%, 0 100%)", boxShadow: "inset 0 0 10px rgba(0,0,0,0.35)" }} />
      <span className="-mt-3 block h-6 w-32 rounded-[50%]" style={{ background: "linear-gradient(180deg, #5a5a60, #050505)", boxShadow: "0 3px 4px rgba(0,0,0,0.5)" }}>
        <span className="mx-auto mt-1.5 block h-3 w-24 rounded-[50%]" style={{ background: "radial-gradient(ellipse at 50% 30%, #1a1a1a, #000)", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.9)" }} />
      </span>
    </div>
  );
}

function Embouchure() {
  return (
    <div aria-hidden className="flex flex-col items-center gap-2 pb-1">
      <span className="h-6 w-4 rounded-[50%]" style={{ background: "radial-gradient(ellipse at 50% 40%, #0e0a02, #4a3a0e)", boxShadow: "inset 0 2px 3px rgba(0,0,0,0.8), 0 0 0 2px rgba(255,246,210,0.45)" }} />
      <span className="h-5 w-3 rounded-[50%]" style={{ background: "linear-gradient(180deg, #fbf3d8, #d8ccaa)", boxShadow: "inset 0 0 0 1.5px #4a3a0e" }} />
    </div>
  );
}

function holeStyle(skin: Skin, lit: boolean): CSSProperties {
  if (skin.hole === "cup") {
    return {
      background: lit ? skin.keyHit : skin.key,
      boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 -2px 3px rgba(0,0,0,0.35), 0 2px 3px rgba(0,0,0,0.5), 0 0 0 3px #aab3bd",
    };
  }
  if (skin.hole === "bore") {
    return {
      background: lit ? skin.keyHit : skin.key,
      boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 3px 5px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.25)",
    };
  }
  return {
    background: lit ? skin.keyHit : skin.key,
    boxShadow: lit ? "0 0 12px 3px rgba(255,225,140,0.8)" : "inset 0 3px 5px rgba(0,0,0,0.7), 0 1px 0 rgba(255,255,255,0.3)",
  };
}

interface Props {
  variant: WindVariant;
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function WindBoard({ variant, targetMidi, onPress, onSound }: Props) {
  const skin = SKINS[variant];
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const midi = NOTES[Number(id)];
    if (first) onPress(midi);
    else onSound(midi);
  });

  return (
    <section aria-label={skin.name} className="mx-auto w-full max-w-xs" style={{ filter: "drop-shadow(0 16px 12px rgba(0, 0, 0, 0.45))" }}>
      <div className={`flex flex-col items-center ${variant === "sax" ? "-translate-x-8" : ""}`}>
        <div style={{ zoom: 0.85 }}>
          <Cap skin={skin} />
        </div>
        <div
          role="group"
          aria-label="八個按鍵，由上到下是高音 1 到中音 1，手指在鍵上滑過可以連奏"
          className={`relative flex ${skin.width} flex-col items-center gap-1.5 px-1 py-4`}
          style={{ background: skin.body, boxShadow: "inset 0 0 10px rgba(0,0,0,0.35)", touchAction: "none" }}
          {...bind}
        >
          {skin.nodes && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {skin.nodes.at.map((at) => (
                <span key={at} className="absolute inset-x-0 h-1.5" style={{ top: `${at}%`, background: skin.nodes?.color, boxShadow: "0 1px 0 rgba(255,255,255,0.35), 0 -1px 0 rgba(0,0,0,0.35)", opacity: variant === "flute" ? 0.55 : 0.85 }} />
              ))}
            </div>
          )}
          {skin.binding && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <span className="absolute inset-x-0 top-0 h-5" style={{ background: skin.binding }} />
              <span className="absolute inset-x-0 bottom-0 h-5" style={{ background: skin.binding }} />
            </div>
          )}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <span className="absolute inset-y-2 left-[24%] w-[7%] rounded-full" style={{ background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.4) 12%, rgba(255,255,255,0.22) 88%, transparent)", filter: "blur(1.5px)" }} />
            <span className="absolute inset-x-0 top-0 h-3" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35), transparent)" }} />
            <span className="absolute inset-x-0 bottom-0 h-4" style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.35), transparent)" }} />
          </div>
          {variant === "flute" && <span aria-hidden className="pointer-events-none absolute inset-y-3 right-1 w-[3px] rounded-full" style={{ background: "linear-gradient(90deg, #9aa3ac, #f4f6f8, #7e8791)" }} />}
          {variant === "dizi" && <Embouchure />}
          {NOTES.map((midi, i) => {
            const lit = active.includes(String(i));
            const label = degreeLabel(midi);
            return (
              <div key={i} className="relative z-10 mx-auto shrink-0" style={{ width: skin.holePx, height: skin.holePx }}>
                <button
                  type="button"
                  data-pad={i}
                  aria-label={label ?? String(midi)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={keyboard(String(i))}
                  className="absolute inset-0 select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ touchAction: "none", ...holeStyle(skin, lit) }}
                />
                {targetMidi === midi && <div aria-hidden className="pointer-events-none absolute -inset-1.5 rounded-full ring-2 ring-primary" />}
                <span aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-mono text-sm font-semibold" style={{ color: lit ? "#3a2305" : skin.label }}>
                  {label}
                </span>
              </div>
            );
          })}
          <div aria-hidden className="pointer-events-none w-full shrink-0" style={{ height: skin.lowerPx }} />
        </div>
        <Tail variant={variant} skin={skin} />
      </div>
    </section>
  );
}
