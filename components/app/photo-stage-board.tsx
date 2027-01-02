"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import useSWR from "swr";
import { fetchPhotoMap } from "@/lib/api-base";
import { FlipHorizontal2, Maximize2, RotateCcw, RotateCw, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { SHAMISEN, OUD, SITAR, MORIN_KHUUR, PIPA, YUEQIN, LIUQIN, RUAN, ERHU, VIOLIN, BANJO, MANDOLIN, ELECTRIC_GUITAR, ELECTRIC_BASS, UKULELE, GUITAR } from "./string-board";
import type { StringTuning } from "./string-board";

const TAISHO: StringTuning = { label: "大正琴", open: [60, 60], frets: 12, head: "small", body: "ukulele" };
/** 獨弦琴只彈 C 大調音階：1 2 3 4 5 6 7 1̇ 2̇ 3̇ 4̇ 5̇ */
const DANBAU_SNAP = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
const DANBAU: StringTuning = { label: "獨弦琴", open: [60], frets: 19, head: "small", body: "ukulele" };

/** 古箏 21 根弦，五聲音階（C 宮調）由 C2 到 C6；索引 0 是照片最左邊的高音弦 */
const ZHENG_COUNT = 21;
const ZHENG_PITCHES = Array.from({ length: ZHENG_COUNT }, (_, k) => 36 + 12 * Math.floor(k / 5) + [0, 2, 4, 7, 9][k % 5]).reverse();
const ZHENG: StringTuning = { label: "古箏", open: ZHENG_PITCHES, frets: 0, head: "small", body: "ukulele" };
const zhengRow = (from: number, to: number) => Array.from({ length: ZHENG_COUNT }, (_, i) => +(from + ((to - from) * i) / (ZHENG_COUNT - 1)).toFixed(4));

/** 古琴七根弦的空弦音，與原本的古琴相同；索引 0 是照片最左邊的高音弦 */
const GUQIN_PITCHES = [76, 72, 67, 62, 57, 52, 48];
const GUQIN: StringTuning = { label: "古琴", open: GUQIN_PITCHES, frets: 0, head: "small", body: "ukulele" };

/** 口琴 22 個音（與原本的口琴相同），照片上由左到右、由低到高 */
const HARMONICA_PITCHES = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
const HARMONICA: StringTuning = { label: "口琴", open: HARMONICA_PITCHES, frets: 0, head: "small", body: "ukulele" };

interface PhotoKey {
  x: number;
  y: number;
  midi: number;
  black: boolean;
  /** 有寬高時畫成長方形琴鍵（鋼琴），x、y 是中心點；沒有時畫成圓形按鍵 */
  w?: number;
  h?: number;
  /** 長方形琴鍵的傾斜角度（度，順時針為正），用來對準照片裡斜放的音條 */
  r?: number;
}

/** 鋼琴 88 鍵（A0 到 C8）：52 個白鍵、36 個黑鍵，位置都是照片寬高的比例 */
const PIANO_AREA = { x0: 0.042, x1: 0.958, yTop: 0.515, yBottom: 0.602, blackH: 0.052 };
const PIANO_BLACK_PCS = new Set([1, 3, 6, 8, 10]);
const PIANO_KEYS: PhotoKey[] = (() => {
  const whites: PhotoKey[] = [];
  const blacks: PhotoKey[] = [];
  const whiteCount = Array.from({ length: 88 }, (_, i) => 21 + i).filter((m) => !PIANO_BLACK_PCS.has(m % 12)).length;
  const ww = (PIANO_AREA.x1 - PIANO_AREA.x0) / whiteCount;
  const wh = PIANO_AREA.yBottom - PIANO_AREA.yTop;
  let wi = 0;
  for (let midi = 21; midi <= 108; midi++) {
    if (PIANO_BLACK_PCS.has(midi % 12)) {
      blacks.push({ x: PIANO_AREA.x0 + wi * ww, y: PIANO_AREA.yTop + PIANO_AREA.blackH / 2, midi, black: true, w: ww * 0.62, h: PIANO_AREA.blackH });
    } else {
      whites.push({ x: PIANO_AREA.x0 + wi * ww + ww / 2, y: PIANO_AREA.yTop + wh / 2, midi, black: false, w: ww, h: wh });
      wi += 1;
    }
  }
  return [...whites, ...blacks];
})();

/** 揚琴 21 根弦：由上到下是高音 7 到 1、中音 7 到 1、低音 7 到 1；照片是梯形，越下面的弦越長 */
const YANGQIN_AREA = { yTop: 0.2, yBottom: 0.49, cx: 0.49, topHalf: 0.17, bottomHalf: 0.36, topLeft: 0.2, bottomLeft: 0.3 };
const YANGQIN_SEMI = [11, 9, 7, 5, 4, 2, 0];
/** 後面有半音的自然音（C、D、F、G、A）；C 大調的升 C、升 D、升 F、升 G、升 A */
const SHARP_PCS = new Set([0, 2, 5, 7, 9]);
/** 揚琴每根弦以琴馬分成左右兩段：右段是主音，左段是高半音 */
const YANGQIN_SHARP_SPLIT = 0.34;
const YANGQIN_KEYS: PhotoKey[] = Array.from({ length: 21 }, (_, i) => {
  const f = (i + 0.5) / 21;
  const rowH = (YANGQIN_AREA.yBottom - YANGQIN_AREA.yTop) / 21;
  const half = YANGQIN_AREA.topHalf + (YANGQIN_AREA.bottomHalf - YANGQIN_AREA.topHalf) * f;
  const base = [72, 60, 48][Math.floor(i / 7)];
  const midi = base + YANGQIN_SEMI[i % 7];
  const y = YANGQIN_AREA.yTop + rowH * (i + 0.5);
  const leftHalf = YANGQIN_AREA.topLeft + (YANGQIN_AREA.bottomLeft - YANGQIN_AREA.topLeft) * f;
  const left = YANGQIN_AREA.cx - leftHalf;
  const full = leftHalf + half;
  const hasSharp = SHARP_PCS.has(midi % 12);
  const s = hasSharp ? YANGQIN_SHARP_SPLIT : 0;
  const main: PhotoKey = { x: left + full * (s + (1 - s) / 2), y, midi, black: false, w: full * (1 - s), h: rowH * 0.92 };
  const sharp: PhotoKey[] = hasSharp ? [{ x: left + (full * s) / 2, y, midi: midi + 1, black: true, w: full * s, h: rowH * 0.92 }] : [];
  return [main, ...sharp];
}).flat();

/** 由低到高的 21 個音：低音 1 到 7、中音 1 到 7、高音 1 到 7 */
const ASCENDING_21 = [48, 50].concat([52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83]);

/** 鐘琴 D03（重做）：照片上排的 21 片音條，左低右高，音條由左往右越來越短；半音音條在更上方 */
const GLOCK_ASPECT = 276 / 240;
/** 正面往前拍攝，近端寬、遠端窄：音條呈八字形，左邊斜向 /，中間直立 |，右邊斜向 \ */
const GLOCK_MIDI = [...ASCENDING_21, 84];
/** 整個格線以左邊為軸心，右邊往左（逆時針）轉 8 度，貼齊照片邊緣 */
const GLOCK_TILT = (4 * Math.PI) / 180;
const GLOCK_PIVOT = { x: 0.08, y: 0.42 };
const glockTurn = (x: number, y: number) => {
  const px = (x - GLOCK_PIVOT.x) * GLOCK_ASPECT;
  const py = y - GLOCK_PIVOT.y;
  return {
    x: GLOCK_PIVOT.x + (px * Math.cos(GLOCK_TILT) + py * Math.sin(GLOCK_TILT)) / GLOCK_ASPECT,
    y: GLOCK_PIVOT.y + (-px * Math.sin(GLOCK_TILT) + py * Math.cos(GLOCK_TILT)),
  };
};
const GLOCK_BARS = GLOCK_MIDI.map((midi, i) => {
  const t = i / (GLOCK_MIDI.length - 1);
  const u = (t - 0.5) * 2;
  const near = glockTurn(0.5 + u * 0.4 + 0.019, 0.41 - t * 0.03);
  const far = glockTurn(0.5 + u * 0.31 + 0.038, 0.22 + t * 0.07);
  const dxp = (far.x - near.x) * GLOCK_ASPECT;
  const dyp = far.y - near.y;
  return { midi, nx: near.x, ny: near.y, fx: far.x, fy: far.y, len: Math.hypot(dxp, dyp), r: (Math.atan2(dxp, -dyp) * 180) / Math.PI };
});
const GLOCK_NATURALS: PhotoKey[] = GLOCK_BARS.map((b) => ({
  x: (b.nx + b.fx) / 2, y: (b.ny + b.fy) / 2, midi: b.midi, black: false, w: 0.026, h: b.len, r: b.r,
}));
const GLOCK_KEYS: PhotoKey[] = [
  ...GLOCK_NATURALS,
  ...GLOCK_BARS.flatMap((b, i, all): PhotoKey[] => {
    const next = all[i + 1];
    if (!next || !SHARP_PCS.has(b.midi % 12)) return [];
    return [{ x: (b.fx + next.fx) / 2, y: (b.fy + next.fy) / 2 - 0.02, midi: b.midi + 1, black: true, w: 0.02, h: 0.07, r: (b.r + next.r) / 2 }];
  }),
];

/** 木琴 D04：取右邊那一排 19 片長音條，下低上高，音條越往上越短 */
const MARIMBA_NATURALS: PhotoKey[] = ASCENDING_21.slice(0, 19).map((midi, i) => {
  const t = i / 18;
  return { x: 0.74 - t * 0.14, y: 0.945 - i * 0.0485, midi, black: false, w: 0.4 - t * 0.18, h: 0.042 };
});
/** 左邊那一排是半音音條，夾在兩片相鄰的長音條中間 */
const MARIMBA_KEYS: PhotoKey[] = [
  ...MARIMBA_NATURALS,
  ...MARIMBA_NATURALS.flatMap((k, i, all): PhotoKey[] => {
    if (!SHARP_PCS.has(k.midi % 12) || !all[i + 1]) return [];
    const t = i / 18;
    return [{ x: 0.3 + t * 0.04, y: (k.y + all[i + 1].y) / 2, midi: k.midi + 1, black: true, w: 0.36 - t * 0.16, h: 0.036 }];
  }),
];

/** 拇指琴 D05：照片有 17 根琴齒，取中間 15 根；最低音在正中央，其餘左右交錯往外越來越高 */
const KALIMBA_SCALE = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
const KALIMBA_ORDER = (() => {
  const row: number[] = [0];
  KALIMBA_SCALE.forEach((_, i) => {
    if (i === 0) return;
    if (i % 2 === 1) row.unshift(i);
    else row.push(i);
  });
  return row;
})();
const KALIMBA_KEYS: PhotoKey[] = KALIMBA_ORDER.map((noteIndex, slot) => {
  const p = slot + 1;
  const bottom = 0.36 + 0.23 * (1 - Math.abs(p - 8) / 8);
  const top = 0.24;
  return { x: 0.157 + p * 0.0428, y: (top + bottom) / 2, midi: KALIMBA_SCALE[noteIndex], black: false, w: 0.034, h: bottom - top };
});

/** 手碟 D06：中央是最低音，其餘 7 個音區順時針由左上開始往高排 */
const HANDPAN_SPOTS: Array<[number, number, number, number]> = [
  [0.52, 0.5, 60, 0.15],
  [0.37, 0.22, 62, 0.1],
  [0.61, 0.21, 64, 0.1],
  [0.8, 0.34, 65, 0.1],
  [0.84, 0.55, 67, 0.1],
  [0.73, 0.75, 69, 0.1],
  [0.25, 0.7, 71, 0.1],
  [0.19, 0.42, 72, 0.12],
];
const HANDPAN_KEYS: PhotoKey[] = HANDPAN_SPOTS.map(([x, y, midi, size]) => ({ x, y, midi, black: false, w: size, h: size }));

/** 排笛 D07：照片有 20 多根管，取 11 根；左邊短管是高音，右邊長管是低音 */
const PANPIPE_MIDI = [72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55];
const PANPIPE_KEYS: PhotoKey[] = PANPIPE_MIDI.map((midi, j) => {
  const t = j / 10;
  const top = 0.3;
  const bottom = 0.4 + t * 0.53;
  return { x: 0.08 + j * 0.081, y: (top + bottom) / 2, midi, black: false, w: 0.07, h: bottom - top };
});

/** 陶笛 D08：取 8 個音孔，由左到右音由低到高 */
const OCARINA_SPOTS: Array<[number, number]> = [
  [0.18, 0.63], [0.28, 0.6], [0.39, 0.54], [0.47, 0.5],
  [0.5, 0.75], [0.59, 0.7], [0.7, 0.61], [0.81, 0.63],
];
const OCARINA_MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
const OCARINA_KEYS: PhotoKey[] = OCARINA_SPOTS.map(([x, y], i) => ({ x, y, midi: OCARINA_MIDI[i], black: false, w: 0.07, h: 0.07 }));

/** 手風琴 D09：右手 19 個白鍵，最上面是低音 4，往下音越來越高，到高音 1 的兩點；黑鍵 13 個 */
const ACCORDION_WHITE_MIDI = [53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
const ACCORDION_PITCH = 0.0387;
const ACCORDION_SHIFT_X = ACCORDION_PITCH;
const ACCORDION_SHIFT_Y = -ACCORDION_PITCH * 1.25;
const ACCORDION_TILT = -2.7;
/** 上端不動，整體往下均等增寬半個音格 */
const ACCORDION_ROW = ACCORDION_PITCH * (19.5 / 19);
/** 上端不動，下端整體往右移 1 個音格（從上到下線性漸增） */
const accordionShear = (t: number) => ACCORDION_PITCH * (t / 18);
/** 左側不動，右側往左縮回 4 個音格（先前 3+1/3 個，再縮 2/3 個） */
const ACCORDION_WHITE_W = 0.278;
const ACCORDION_SQUEEZE = (ACCORDION_WHITE_W - ACCORDION_PITCH * 4) / ACCORDION_WHITE_W;
const ACCORDION_WHITES: PhotoKey[] = ACCORDION_WHITE_MIDI.map((midi, i) => ({
  x: 0.161 + ACCORDION_SHIFT_X + i * 0.0011 + accordionShear(i) + (ACCORDION_WHITE_W * (ACCORDION_SQUEEZE - 1)) / 2,
  y: 0.17 + ACCORDION_SHIFT_Y + ACCORDION_ROW * (i + 0.5) - ACCORDION_PITCH / 6,
  midi, black: false, w: ACCORDION_WHITE_W * ACCORDION_SQUEEZE, h: ACCORDION_ROW * 0.94, r: ACCORDION_TILT,
}));
/** 黑鍵在兩個相鄰白鍵的交界處，只有相差全音的白鍵之間才有 */
const ACCORDION_KEYS: PhotoKey[] = [
  ...ACCORDION_WHITES,
  ...ACCORDION_WHITE_MIDI.flatMap((midi, i): PhotoKey[] => {
    const next = ACCORDION_WHITE_MIDI[i + 1];
    if (next === undefined || next - midi !== 2) return [];
    return [{
      x: 0.161 + (0.26 - 0.161) * ACCORDION_SQUEEZE + ACCORDION_SHIFT_X + i * 0.0011 + accordionShear(i + 0.5),
      y: 0.17 + ACCORDION_SHIFT_Y + ACCORDION_ROW * (i + 1) - (ACCORDION_PITCH / 3) * 0.856,
      midi: midi + 1, black: true, w: 0.12 * ACCORDION_SQUEEZE, h: ACCORDION_ROW * 0.6, r: ACCORDION_TILT,
    }];
  }),
];

/** 箜篌 D10：23 根弦（現代七聲音階 C 大調），左邊短弦是高音，右邊長弦是低音；C 弦紅色、F 弦藍色，其餘黃色 */
const HARP_PHOTO_MIDI = [84, 83, 81, 79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55, 53, 52, 50, 48, 47];
const HARP_GAP = 0.5 / 22;
/** 整組弦往上抬：最左 5 個間距，最右 20 個間距，中間漸開 */
const harpLift = (i: number) => HARP_GAP * (5 + (15 * i) / 22);
/** 上端接點連成開放式喇叭狀的弧線：左邊緩、右邊越往上拉越陡（二次曲線），最左 5 個間距，最右 22 個間距 */
const harpTopLift = (i: number) => HARP_GAP * (5 + 17 * (i / 22) ** 2);
const HARP_COLORS = HARP_PHOTO_MIDI.map((m) => (m % 12 === 0 ? "#d23b3b" : m % 12 === 5 ? "#3b6fd2" : "#5d6369"));

/** 日本箏 h24（橫式）：13 根弦由上到下是一、二…十、斗、為、巾，採「平調子」：第一弦借音與第五弦同為 D4，第二弦 G3 為全琴最低音，其餘 G A 降B D 降E 依序往高音循環到 A5 */
const KOTO_PHOTO_MIDI = [62, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81];
const spread = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => +(from + ((to - from) * i) / (n - 1)).toFixed(4));
/** 箜篌弦端目前位置：上端右邊往下移 5 個間距；下端最左不動、最右往下延伸 1.25 倍目前長度，中間漸進 */
const HARP_TOP_BASE = spread(0.34, 0.555, 23).map((y, i) => y - harpTopLift(i));
const HARP_BOTTOM_BASE = spread(0.5, 0.8, 23).map((y, i) => y - harpLift(i));
const HARP_TOP_X = spread(0.3 - HARP_GAP * 0.5, 0.8 - HARP_GAP * 0.5, 23);
const HARP_TOP_Y = HARP_TOP_BASE.map((y, i) => +(y + HARP_GAP * 5 * (i / 22)).toFixed(4));
const HARP_BOTTOM_Y = HARP_BOTTOM_BASE.map((y, i) => +(y + 1.25 * (y - HARP_TOP_BASE[i]) * (i / 22) + HARP_GAP * 5 * (i / 22)).toFixed(4));
/** 最右 3 條弦斜度不變；其餘弦上端不動、先拉回垂直，再往左斜 5 度（照片長寬比未知，先以 1:1 換算） */
const HARP_LEAN = Math.tan((10 * Math.PI) / 180);
const HARP_BRIDGE_EXTRA = HARP_GAP * 4;
const HARP_BOTTOM_X_BEFORE_BRIDGE = spread(0.3 - HARP_GAP * 5.5, 0.8 - HARP_GAP * 5.5, 23).map((x, i) =>
  i < 20 ? +(HARP_TOP_X[i] - HARP_LEAN * (HARP_BOTTOM_Y[i] - HARP_TOP_Y[i]) - HARP_GAP).toFixed(4) : x,
);
/** 所有弦沿著原本的斜度再往下延伸到下端的琴馬 */
const HARP_BOTTOM_X_AT_BRIDGE = HARP_BOTTOM_X_BEFORE_BRIDGE.map((x, i) => {
  const run = HARP_BOTTOM_Y[i] - HARP_TOP_Y[i];
  return +(x + ((x - HARP_TOP_X[i]) / run) * HARP_BRIDGE_EXTRA).toFixed(4);
});
/** 最右第 1 條弦下端縮回 4 個間距、第 2 條縮回 2 個間距（沿著弦的方向） */
const harpRetract = (i: number) => (i === 22 ? HARP_GAP * 4 : i === 21 ? HARP_GAP * 2 : i === 0 ? HARP_GAP * 2 : 0);
const HARP_BOTTOM_Y_AT_BRIDGE = HARP_BOTTOM_Y.map((y, i) => +(y + HARP_BRIDGE_EXTRA - harpRetract(i)).toFixed(4));
const HARP_BOTTOM_X = HARP_BOTTOM_X_AT_BRIDGE.map((x, i) => {
  const run = HARP_BOTTOM_Y[i] + HARP_BRIDGE_EXTRA - HARP_TOP_Y[i];
  return +(x - ((x - HARP_TOP_X[i]) / run) * harpRetract(i)).toFixed(4);
});
/** 右邊算起第 1～15 條弦（索引 8～22）：下端等距縮小、總寬度向左縮減 1 個間距；上端維持原本間距（等於從縮小後再放大 1 個間距，並向右推移），左側不動 */
const harpSqueezeRight = (xs: number[]) => xs.map((x, i) => (i < 8 ? x : +(xs[8] + ((x - xs[8]) * 13) / 14).toFixed(4)));
const HARP_BOTTOM_X_SQUEEZED = harpSqueezeRight(HARP_BOTTOM_X);
/** 過了琴馬之後，弦往下垂直拉下一小段 */
const HARP_DROP_Y = HARP_BOTTOM_Y_AT_BRIDGE.map((y) => +(y + HARP_GAP * 1.5).toFixed(4));
const KOTO_CREAM = Array.from({ length: 13 }, () => "#f6ecd6");

/** 印度琴 D11 的七條主弦，由左到右：旋律弦、三條伴奏弦、一條低音弦，最右兩條是節奏弦（Chikari，中音 Sa 與高音 Sa） */
const INDIAN_TONES = [60, 55, 55, 48, 43, 60, 72];

/** 伽倻琴 h23（散調定弦）：12 根弦沿著斜排的琴馬，由上到下是第 12 弦到第 1 弦（高音到低音），沒有半音 */
const GAYAGEUM_PHOTO_MIDI = [86, 84, 81, 79, 76, 74, 72, 69, 67, 62, 60, 55];
const GAYAGEUM_CREAM = Array.from({ length: 12 }, () => "#f6ecd6");

/** 管樂 D13 到 D18：8 個按孔，由上到下是高音 1 到中音 1 */
const WIND_MIDI = [72, 71, 69, 67, 65, 64, 62, 60];
function windKeys(points: [number, number][], w: number, h: number): PhotoKey[] {
  return points.map(([x, y], i) => ({ x, y, midi: WIND_MIDI[i], black: false, w, h }));
}
const DIZI_KEYS = windKeys([[0.39, 0.385], [0.496, 0.491], [0.6, 0.588], [0.64, 0.622], [0.67, 0.659], [0.713, 0.703], [0.745, 0.733], [0.785, 0.774]], 0.04, 0.04);
const XIAO_KEYS = windKeys([[0.374, 0.344], [0.404, 0.379], [0.431, 0.404], [0.513, 0.487], [0.552, 0.524], [0.598, 0.57], [0.64, 0.613], [0.69, 0.663]], 0.04, 0.04);
const SUONA_KEYS = windKeys([[0.52, 0.235], [0.467, 0.271], [0.467, 0.349], [0.467, 0.399], [0.467, 0.463], [0.467, 0.529], [0.467, 0.584], [0.467, 0.653]], 0.1, 0.04);
const SAX_KEYS = windKeys([[0.496, 0.353], [0.528, 0.419], [0.504, 0.491], [0.488, 0.553], [0.485, 0.612], [0.48, 0.665], [0.474, 0.715], [0.47, 0.76]], 0.07, 0.04);
const FLUTE_KEYS = windKeys([[0.476, 0.453], [0.528, 0.513], [0.574, 0.531], [0.62, 0.594], [0.657, 0.633], [0.689, 0.665], [0.737, 0.71], [0.787, 0.764]], 0.045, 0.045);
/** 伸縮喇叭 D12：沿著右側拉管由上到下排 8 個音點，上面是高音 */
const TROMBONE_KEYS = windKeys([[0.78, 0.12], [0.78, 0.2], [0.78, 0.28], [0.78, 0.36], [0.78, 0.44], [0.78, 0.52], [0.78, 0.6], [0.78, 0.68]], 0.2, 0.075);
const CLARINET_KEYS = windKeys([[0.487, 0.32], [0.49, 0.392], [0.495, 0.438], [0.495, 0.486], [0.495, 0.535], [0.495, 0.567], [0.493, 0.6], [0.495, 0.632]], 0.07, 0.03);

/** 大正琴：15 個白色正音鍵與 12 個黑色升降音鍵，位置都是原圖寬高的比例 */
const TAISHO_WHITE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
const TAISHO_BLACK = [
  { t: -0.5, midi: 58 }, { t: 0.5, midi: 61 }, { t: 1.5, midi: 63 }, { t: 3.5, midi: 66 }, { t: 4.5, midi: 68 }, { t: 5.5, midi: 70 },
  { t: 7.5, midi: 73 }, { t: 8.5, midi: 75 }, { t: 10.5, midi: 78 }, { t: 11.5, midi: 80 }, { t: 12.5, midi: 82 }, { t: 14.5, midi: 85 },
];
const KEY_LINE = { x1: 0.207, y1: 0.29, x2: 0.61, y2: 0.57 };
const BLACK_OFFSET = { dx: 0.02, dy: -0.04 };
const keyAt = (t: number) => ({ x: KEY_LINE.x1 + ((KEY_LINE.x2 - KEY_LINE.x1) * t) / 14, y: KEY_LINE.y1 + ((KEY_LINE.y2 - KEY_LINE.y1) * t) / 14 });
const TAISHO_KEYS: PhotoKey[] = [
  ...TAISHO_WHITE.map((midi, i) => ({ ...keyAt(i), midi, black: false })),
  ...TAISHO_BLACK.map(({ t, midi }) => {
    const p = keyAt(t);
    return { x: p.x + BLACK_OFFSET.dx, y: p.y + BLACK_OFFSET.dy, midi, black: true };
  }),
];

const JIANPU_NAMES = ["1", "\u266F1", "2", "\u266F2", "3", "4", "\u266F4", "5", "\u266F5", "6", "\u266F6", "7"];
const LETTER_NAMES = ["C", "C\u266F", "D", "D\u266F", "E", "F", "F\u266F", "G", "G\u266F", "A", "A\u266F", "B"];
/** 簡譜音名，高八度加上點、低八度加下點 */
const jianpuOf = (midi: number) => {
  const octave = Math.floor(midi / 12) - 5;
  const mark = octave > 0 ? "\u0307".repeat(octave) : "\u0323".repeat(-octave);
  return JIANPU_NAMES[((midi % 12) + 12) % 12] + mark;
};
const letterOf = (midi: number) => LETTER_NAMES[((midi % 12) + 12) % 12];

const CELLO: StringTuning = { label: "大提琴", open: [57, 50, 43, 36], frets: 12, head: "scroll", body: "violin", fret: "none" };
CELLO.frets = 24;

interface StageSpec {
  src: string;
  label: string;
  tuning: StringTuning;
  /** 讓琴頭朝左、琴身朝右所需的旋轉角度（度）；已含原圖的傾斜修正 */
  angle: number;
  /** 圖片區底色，與原圖背景相同 */
  bg: string;
  /** 照片上的弦線：座標都是原圖寬高的比例（0～1），由琴枕（nut）拉到琴橋（bridge） */
  strings?: StringLayout;
  /** 按鍵式樂器（大正琴）：直接在照片上放按鍵，沒有弦線 */
  keys?: PhotoKey[];
  /** 放在照片裡面、跟著照片一起移動縮放的操作區（口琴），座標與大小都是原圖寬高的比例 */
  overlay?: { x: number; y: number; w: number; h: number };
  /** 長方形按鍵上音符字體的倍率 */
  labelScale?: number;
}

interface StringLayout {
  /** 琴橋（B 點）之後再收攏到最底部固定點（C 點）的外觀線，只畫出來不彈奏 */
  tail?: { x: number[]; y: number | number[] };
  /** 蓋在弦上面的白色鞍馬（二胡），中心點與大小都是原圖寬高的比例，只畫出來不彈奏 */
  saddle?: { x: number; y: number; w: number; h: number };
  /** 弦在琴枕之前，從調節桿拉到琴枕起點的外觀線，只畫出來不彈奏 */
  lead?: { x: number[]; y: number[] };
  /** 每條弦在琴枕端的橫向位置（原圖寬度比例），由右到左排列 */
  top: number[];
  /** 每條弦在琴橋端的橫向位置 */
  bottom: number[];
  /** 琴枕端的縱向位置；給陣列時每條弦各自起點（古箏的琴頭是弧形） */
  topY: number | number[];
  /** 琴橋端的縱向位置；給陣列時每條弦各自落點（琴馬板是斜的） */
  bottomY: number | number[];
  /** 每條弦的粗細倍率，數量就是弦數 */
  thickness: number[];
  /** 每條弦實際發出的空弦音（成對弦的樂器用） */
  tones?: number[];
  /** 短弦（班卓琴第 5 弦）：只從指定琴格的位置開始畫，音符仍依整條琴頸的琴格計算 */
  shortFrom?: { index: number; fret: number };
  /** 每條弦各自的顏色（覆蓋自動配色） */
  colors?: string[];
  /** 只允許按在這些琴格上，並在弦上標出音符（獨弦琴） */
  snap?: number[];
  /** 成對的弦也各自標音符（月琴） */
  labelAll?: boolean;
  /** 在每個音符位置畫一小段橫向音符線（印度琴） */
  ticks?: boolean;
  /** 弦很密時，相鄰弦的音名上下錯開，避免疊在一起 */
  stagger?: boolean;
  /** 雙弦組：兩弦兩弦一組（最後一條單弦），撥一條時同組的另一條弦也會共鳴發聲 */
  courses?: boolean;
  /** 搭配 stagger：半音（升降）的音名排在最外一排，全音排在內兩排 */
  accidentalRow?: boolean;
  /** 弦上音名的字體倍率 */
  labelScale?: number;
  /** 琴格音符的字體倍率 */
  fretLabelScale?: number;
  /** 照片本身的濾鏡（用來淡化照片上原有的弦，凸顯畫上去的弦） */
  photoFilter?: string;
  /** 空弦音名那一排，以畫面最左邊的音名為軸心，順時針轉的角度（度） */
  labelTilt?: number;
  }

/** 用真實照片當作樂器外觀，直接在照片的弦上彈奏 */
export const PHOTO_STAGE: Record<string, StageSpec> = {
  piano: {
    src: "/D01.jpg", label: "鋼琴",
    tuning: { label: "鋼琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: PIANO_KEYS,
  },
  yangqin: {
    src: "/D02.jpg", label: "揚琴",
    tuning: { label: "揚琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: YANGQIN_KEYS,
  },
  glock: {
    src: "/D03.jpg", label: "鐵琴",
    tuning: { label: "鐵琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: GLOCK_KEYS,
  },
  marimba: {
    src: "/D04.jpg", label: "木琴",
    tuning: { label: "木琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#d9c9a6",
    keys: MARIMBA_KEYS,
  },
  kalimba: {
    src: "/D05.jpg", label: "拇指琴",
    tuning: { label: "拇指琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#8b6a4a",
    keys: KALIMBA_KEYS,
  },
  dizi: {
    src: "/D13.jpg", label: "笛子",
    tuning: { label: "笛子", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: DIZI_KEYS,
  },
  xiao: {
    src: "/D14.jpg", label: "簫",
    tuning: { label: "簫", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: XIAO_KEYS,
  },
  suona: {
    src: "/D15.jpg", label: "嗩吶",
    tuning: { label: "嗩吶", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: SUONA_KEYS,
  },
  sax: {
    src: "/D16.jpg", label: "薩克斯風",
    tuning: { label: "薩克斯風", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: SAX_KEYS,
  },
  flute: {
    src: "/D17.jpg", label: "長笛",
    tuning: { label: "長笛", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: FLUTE_KEYS,
  },
  clarinet: {
    src: "/D18.jpg", label: "單簧管",
    tuning: { label: "單簧管", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: CLARINET_KEYS,
  },
  accordion: {
    src: "/D09.jpg", label: "手風琴",
    tuning: { label: "手風琴", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#a8a9ab",
    keys: ACCORDION_KEYS,
  },
  harp: {
    src: "/D10.jpg", label: "箜篌",
    tuning: { label: "箜篌", open: HARP_PHOTO_MIDI, frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#d8d4cf",
    strings: {
      top: HARP_TOP_X,
      bottom: HARP_BOTTOM_X_SQUEEZED,
      tail: { x: HARP_BOTTOM_X_SQUEEZED, y: HARP_DROP_Y },
      photoFilter: "brightness(1.2) saturate(0.55) contrast(0.7)",
      topY: HARP_TOP_Y,
      bottomY: HARP_BOTTOM_Y_AT_BRIDGE,
      thickness: HARP_PHOTO_MIDI.map((m) => +((0.7 + (84 - m) * 0.035) * 1.5).toFixed(2)),
      tones: HARP_PHOTO_MIDI,
      colors: HARP_COLORS,
      stagger: true,
      labelScale: 0.7,
    },
  },
  indian: {
    src: "/D11.jpg", label: "印度琴",
    tuning: { label: "印度琴", open: INDIAN_TONES, frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    strings: {
      top: spread(0.477, 0.513, 7),
      bottom: spread(0.46, 0.565, 7),
      topY: 0.17,
      bottomY: 0.8,
      thickness: [1.4, 1.8, 1.8, 2.6, 3.2, 1.1, 0.9],
      tones: INDIAN_TONES,
      snap: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24],
      ticks: true,
      labelScale: 0.7,
    },
  },
  trombone: {
    src: "/D12.jpg", label: "伸縮喇叭",
    tuning: { label: "伸縮喇叭", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: TROMBONE_KEYS,
    labelScale: 2,
  },
  koto: {
    src: "/h24.jpg", label: "日本箏",
    tuning: { label: "日本箏", open: KOTO_PHOTO_MIDI, frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    strings: {
      top: spread(0.1525, 0.1525, 13),
      bottom: spread(0.865, 0.865, 13),
      topY: spread(0.3733, 0.6767, 13),
      bottomY: spread(0.3836, 0.7051, 13),
      thickness: KOTO_PHOTO_MIDI.map((m) => +(0.8 + (82 - m) * 0.05).toFixed(2)),
      tones: KOTO_PHOTO_MIDI,
      colors: KOTO_CREAM,
      stagger: true,
      accidentalRow: true,
      labelScale: 0.8,
    },
  },
  gayageum: {
    src: "/h23.jpg", label: "伽倻琴",
    tuning: { label: "伽倻琴", open: GAYAGEUM_PHOTO_MIDI, frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    strings: {
      top: spread(0.095, 0.095, 12),
      bottom: spread(0.8, 0.8, 12),
      topY: spread(0.4626, 0.6299, 12),
      bottomY: spread(0.415, 0.6084, 12),
      thickness: GAYAGEUM_PHOTO_MIDI.map((m) => +(0.8 + (88 - m) * 0.05).toFixed(2)),
      tones: GAYAGEUM_PHOTO_MIDI,
      colors: GAYAGEUM_CREAM,
      stagger: true,
      labelScale: 0.55,
    },
  },
  handpan: {
    src: "/D06.jpg", label: "手碟",
    tuning: { label: "手碟", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: HANDPAN_KEYS,
  },
  panpipe: {
    src: "/D07.jpg", label: "排笛",
    tuning: { label: "排笛", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#8a8d92",
    keys: PANPIPE_KEYS,
  },
  ocarina: {
    src: "/D08.jpg", label: "陶笛",
    tuning: { label: "陶笛", open: [60], frets: 0, head: "small", body: "ukulele" },
    angle: 0, bg: "#ffffff",
    keys: OCARINA_KEYS,
  },
  shamisen: {
    src: "/h01.jpg", label: "三味線", tuning: { ...SHAMISEN, frets: 24 }, angle: -97, bg: "#ffffff",
    strings: { top: [0.62, 0.605, 0.59], bottom: [0.365, 0.343, 0.321], topY: 0.1, bottomY: 0.93, thickness: [1.1, 1.7, 2.4] },
  },
  oud: {
    src: "/h02.jpg", label: "烏德琴", tuning: OUD, angle: -93, bg: "#dcdde8",
    strings: {
      top: [0.553, 0.547, 0.538, 0.532, 0.523, 0.517, 0.508, 0.502, 0.493, 0.487, 0.475],
      bottom: [0.619, 0.609, 0.591, 0.581, 0.563, 0.553, 0.535, 0.525, 0.507, 0.497, 0.474],
      topY: 0.2,
      bottomY: [0.855, 0.855, 0.858, 0.858, 0.861, 0.861, 0.864, 0.864, 0.867, 0.867, 0.87],
      thickness: [0.9, 0.9, 1.2, 1.2, 1.5, 1.5, 1.9, 1.9, 2.4, 2.4, 3.0],
      tones: [67, 67, 62, 62, 57, 57, 52, 52, 47, 47, 42],
      courses: true,
    },
  },
  sitar: {
    src: "/h03.jpg", label: "西塔琴", tuning: { ...SITAR, frets: 22 }, angle: -108, bg: "#ffffff",
    strings: {
      labelTilt: 10,
      top: [0.66, 0.648, 0.636, 0.624, 0.612, 0.6],
      bottom: [0.262, 0.25, 0.238, 0.226, 0.214, 0.202],
      topY: 0.19,
      bottomY: 0.85,
      thickness: [0.9, 1.1, 1.3, 1.6, 2, 2.4],
    },
  },
  morin: {
    src: "/h04.jpg", label: "馬頭琴", tuning: { ...MORIN_KHUUR, frets: 24 }, angle: -94, bg: "#c9c8bc",
    strings: { top: [0.43, 0.402], bottom: [0.325, 0.291], topY: 0.27, bottomY: 0.79, thickness: [1.6, 2.2] },
  },
  pipa: {
    src: "/h05.jpg", label: "琵琶", tuning: { ...PIPA, frets: 27 }, angle: -90, bg: "#d3b681",
    strings: { top: [0.506, 0.494, 0.483, 0.471], bottom: [0.524, 0.498, 0.472, 0.446], topY: 0.245, bottomY: 0.852, thickness: [1.0, 1.4, 1.9, 2.4] },
  },
  yueqin: {
    src: "/h06.jpg", label: "月琴", tuning: { ...YUEQIN, frets: 19 }, angle: -90, bg: "#ffffff",
    strings: {
      top: [0.491, 0.4725, 0.4555, 0.4393],
      bottom: [0.516, 0.485, 0.454, 0.422],
      topY: 0.32,
      bottomY: 0.816,
      thickness: [1.0, 1.0, 1.8, 1.8],
  tones: [74, 67, 62, 55],
  labelAll: true,
    },
  },
  liuqin: {
    src: "/h07.jpg", label: "柳琴", tuning: { ...LIUQIN, frets: 22 }, angle: -90, bg: "#d6b988",
    strings: { top: [0.472, 0.448, 0.424, 0.4], bottom: [0.476, 0.451, 0.421, 0.394], topY: 0.285, bottomY: 0.93, thickness: [1.0, 1.4, 1.9, 2.4] },
  },
  ruan: {
    src: "/h08.jpg", label: "中阮", tuning: { ...RUAN, frets: 19 }, angle: -90, bg: "#d3b27c",
    strings: { top: [0.486, 0.476, 0.468, 0.455], bottom: [0.503, 0.485, 0.466, 0.447], topY: 0.263, bottomY: 0.745, thickness: [1.0, 1.4, 1.9, 2.4] },
  },
  erhu: {
    src: "/h09.jpg", label: "二胡", tuning: { ...ERHU, frets: 24 }, angle: -90, bg: "#bfbfc4",
    strings: { top: [0.473, 0.467], bottom: [0.456, 0.448], lead: { x: [0.452, 0.452], y: [0.296, 0.204] }, saddle: { x: 0.47, y: 0.45, w: 0.022, h: 0.012 }, topY: 0.45, bottomY: 0.965, thickness: [2.0, 1.4], colors: ["#7b8490", "#b8862b"] },
  },
  violin: {
    src: "/h10.jpg", label: "小提琴", tuning: { ...VIOLIN, frets: 24 }, angle: -90, bg: "#ffffff",
    strings: { top: [0.473, 0.46, 0.446, 0.433], bottom: [0.466, 0.437, 0.408, 0.379], topY: 0.19, bottomY: 0.728, thickness: [0.9, 1.2, 1.6, 2.2] },
  },
  cello: {
    src: "/h11.jpg", label: "大提琴", tuning: CELLO, angle: -90, bg: "#ffffff",
    strings: { top: [0.462, 0.4475, 0.431, 0.416], bottom: [0.511, 0.481, 0.443, 0.413], topY: 0.206, bottomY: 0.696, thickness: [0.9, 1.2, 1.7, 2.4] },
  },
  banjo: {
    src: "/h12.jpg", label: "班卓琴", tuning: { ...BANJO, frets: 21 }, angle: -90, bg: "#ffffff",
    strings: { top: [0.5065, 0.4946, 0.4828, 0.471, 0.448], bottom: [0.503, 0.496, 0.489, 0.482, 0.475], topY: 0.17, bottomY: 0.933, thickness: [2.3, 1.7, 1.3, 1.0, 0.9], tones: [50, 55, 59, 62, 67], shortFrom: { index: 4, fret: 5 } },
  },
  mandolin: {
    src: "/h13.jpg", label: "曼陀林", tuning: { ...MANDOLIN, frets: 22 }, angle: -90, bg: "#ffffff",
    strings: {
      top: [0.4915, 0.4875, 0.4785, 0.4745, 0.4655, 0.4615, 0.4525, 0.4485],
      bottom: [0.509, 0.503, 0.479, 0.473, 0.449, 0.443, 0.419, 0.413],
      tail: { x: [0.497, 0.4916, 0.4772, 0.4718, 0.4502, 0.4448, 0.4304, 0.425], y: 0.875 },
      topY: 0.213,
      bottomY: 0.693,
      thickness: [0.9, 0.9, 1.2, 1.2, 1.6, 1.6, 2.2, 2.2],
      tones: [76, 76, 69, 69, 62, 62, 55, 55],
    },
  },
  eguitar: {
    src: "/h14.jpg", label: "電吉他", tuning: { ...ELECTRIC_GUITAR, frets: 24 }, angle: -90, bg: "#ffffff",
    strings: { top: [0.5005, 0.4903, 0.4801, 0.4699, 0.4597, 0.4495], bottom: [0.504, 0.4856, 0.4672, 0.4488, 0.4304, 0.412], topY: 0.11, bottomY: 0.805, thickness: [0.8, 1.0, 1.3, 1.7, 2.1, 2.6] },
  },
  ebass: {
    src: "/h15.jpg", label: "電貝斯", tuning: { ...ELECTRIC_BASS, frets: 21 }, angle: -90, bg: "#d9ab6f",
    strings: {
      fretLabelScale: 1.35, top: [0.459, 0.435, 0.411, 0.387], bottom: [0.49, 0.455, 0.412, 0.366], topY: 0.166, bottomY: 0.9, thickness: [1.2, 1.7, 2.3, 3.0] },
  },
  taisho: {
    src: "/h16.jpg", label: "大正琴", tuning: TAISHO, angle: -32, bg: "#ffffff",
    keys: TAISHO_KEYS,
  },
  danbau: {
    src: "/h17.jpg", label: "獨弦琴", tuning: DANBAU, angle: 7, bg: "#9a9a9a",
    strings: { top: [0.111], bottom: [0.843], topY: 0.37, bottomY: 0.276, thickness: [1.4], snap: DANBAU_SNAP },
  },
  zheng: {
    src: "/h18.jpg", label: "古箏", tuning: ZHENG, angle: 90, bg: "#6e434b",
    strings: {
      top: zhengRow(0.352, 0.655),
      bottom: zhengRow(0.35, 0.655),
      topY: zhengRow(0.326, 0.145),
      bottomY: 0.858,
      thickness: zhengRow(0.7, 2.6),
      tones: ZHENG_PITCHES,
    },
  },
  guqin: {
    src: "/h19.jpg", label: "古琴", tuning: { ...GUQIN, frets: 21 }, angle: 90, bg: "#efeeec",
    strings: {
  top: [0.4029, 0.446, 0.4891, 0.5323, 0.5754, 0.6185, 0.6616],
  bottom: [0.5169, 0.5288, 0.5407, 0.5407, 0.5645, 0.5764, 0.5883],
  topY: 0.135,
  bottomY: 0.925,
      thickness: [0.8, 1.0, 1.3, 1.7, 2.1, 2.5, 3.0],
      tones: GUQIN_PITCHES,
    },
  },
  harmonica: {
    src: "/h20.jpg", label: "口琴", tuning: HARMONICA, angle: 6, bg: "#ffffff",
    overlay: { x: 0.06, y: 0.66, w: 0.88, h: 0.3 },
  },
  ukulele: {
    src: "/h21.jpg", label: "烏克麗麗", tuning: { ...UKULELE, frets: 12 }, angle: -90, bg: "#ffffff",
    strings: { top: [0.5201, 0.4974, 0.4747, 0.452], bottom: [0.5222, 0.4932, 0.4642, 0.4352], topY: 0.239, bottomY: 0.843, thickness: [1.0, 1.3, 1.6, 1.2] },
  },
  guitar: {
    src: "/h22.jpg", label: "木吉他", tuning: { ...GUITAR, frets: 21 }, angle: -90, bg: "#ffffff",
    strings: { top: [0.509, 0.5, 0.491, 0.482, 0.473, 0.464], bottom: [0.5162, 0.5024, 0.4886, 0.4748, 0.461, 0.4472], topY: 0.183, bottomY: 0.798, thickness: [0.8, 1.0, 1.3, 1.7, 2.1, 2.6] },
  },
};

interface Props {
  kind: string;
  targetMidi?: number;
  controls?: ReactNode;
  overlay?: ReactNode;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
  /** 指定音長（秒）與音量的發聲，用來做出急觸、長按、滑音等不同奏法 */
  onNote?: (midi: number, duration: number, volume: number) => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 10;
const ZOOM_STEP = 0.5;
const ZOOM_CYCLE = [1, 1.5, 2, 3, 5, 8];
const BODY_MIN = 0.5;
const BODY_MAX = 2.5;
const BODY_STEP = 0.05;
const BODY_MAX_H = 5;
const BODY_STEP_H = 0.1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, +v.toFixed(3)));
const EDGE_FADE = "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 93%, transparent)";

const STACCATO_MS = 130;
const LONG_PRESS_MS = 380;
const MOVE_PX = 8;

/** 品位 f 在琴枕到琴橋之間的位置（0～1），十二平均律 */
  const fretPos = (f: number) => 1 - Math.pow(2, -f / 12);
  /** 手指實際按的位置：在第 f-1 與第 f 條琴格線的中間 */
  const fretMid = (f: number) => (f <= 0 ? 0 : (fretPos(f - 1) + fretPos(f)) / 2);

interface Gesture {
  pointerId: number;
  startedAt: number;
  string: number;
  fret0: number;
  fretNow: number;
  crossed: number[];
  startPerp: number;
  anchorPerp: number;
  dir: number;
  reversals: number;
  fired: boolean;
  timer: number;
}

export function PhotoStageBoard({ kind, targetMidi, controls, overlay, onPress, onSound, onNote }: Props) {
  const spec = PHOTO_STAGE[kind];
  const [angle, setAngle] = useState(spec.angle);
  const [flipped, setFlipped] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [bodyW, setBodyW] = useState(1);
  const [bodyH, setBodyH] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [prevKind, setPrevKind] = useState(kind);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [remoteFailed, setRemoteFailed] = useState(false);
  const [remoteRejected, setRemoteRejected] = useState(false);
  const [remoteSize, setRemoteSize] = useState({ w: 0, h: 0 });
  const [localSize, setLocalSize] = useState({ w: 0, h: 0 });
  const [banjoType, setBanjoType] = useState<"5" | "irish" | "jazz">("5");
  const { data: photoMap } = useSWR("/api/photos", fetchPhotoMap, { revalidateOnFocus: false });
  const remoteUrl = photoMap?.[kind];
  const usingRemote = Boolean(remoteUrl) && !remoteFailed && !remoteRejected;
  const [touch, setTouch] = useState<{ x: number; y: number; id: number } | null>(null);
  const [hint, setHint] = useState("");
  const [lit, setLit] = useState<number | null>(null);
  const litTimer = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const hintTimer = useRef(0);
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; z0: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const keyDrag = useRef<{ id: number; midi: number } | null>(null);

  if (prevKind !== kind) {
    setPrevKind(kind);
    setAngle(spec.angle);
    setFlipped(false);
    setZoom(1);
    setBodyW(1);
    setBodyH(1);
    setPan({ x: 0, y: 0 });
    setNatural({ w: 0, h: 0 });
    setAttempt(0);
    setFailed(false);
    setRemoteFailed(false);
    setRemoteRejected(false);
    setRemoteSize({ w: 0, h: 0 });
    setLocalSize({ w: 0, h: 0 });
  }

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const photoSrc = usingRemote && remoteUrl ? remoteUrl : attempt === 0 ? spec.src : `/${spec.src.split("/").pop()}`;

  // Keys and strings are laid out for the bundled photo's proportions, so a re-uploaded photo
  // with different proportions must not replace it while the bundled one is still available.
  const ratioDiffers = (a: { w: number; h: number }, b: { w: number; h: number }) =>
    Math.abs(a.w / a.h / (b.w / b.h) - 1) > 0.04;

  // 依旋轉後的外框大小，把照片等比縮放到剛好放進圖片區
  const rad = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotatedW = natural.w * cos + natural.h * sin;
  const rotatedH = natural.w * sin + natural.h * cos;
  const fit = rotatedW > 0 && rotatedH > 0 && box.w > 0 ? Math.min(box.w / rotatedW, box.h / rotatedH) * 0.96 : 0;
  // 寬高加減是在畫面座標上拉伸（旋轉之後才縮放），所以不會讓照片看起來在轉動
  const shownW = natural.w * fit * zoom;
  const shownH = natural.h * fit * zoom;

  const btn =
    "flex size-10 shrink-0 snap-start items-center justify-center rounded-full bg-background text-xs font-medium text-foreground shadow ring-1 ring-border active:scale-95";

  const changeZoom = (delta: number) => setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(z + delta).toFixed(2))));
  const cycleZoom = () => setZoom((z) => ZOOM_CYCLE.find((s) => s > z + 0.01) ?? ZOOM_CYCLE[0]);
  const changeBodyW = (delta: number) => setBodyW((v) => clamp(v + delta, BODY_MIN, BODY_MAX));
  const changeBodyH = (delta: number) => setBodyH((v) => clamp(v + delta, BODY_MIN, BODY_MAX_H));
  const nudge = (delta: number) => setAngle((a) => +(a + delta).toFixed(1));
  const reset = () => {
    setZoom(1);
    setBodyW(1);
    setBodyH(1);
    setPan({ x: 0, y: 0 });
    setAngle(spec.angle);
    setFlipped(false);
  };

  /** 外層若被整個轉了 90 度（直立手機的橫式畫面），螢幕座標要換回圖片區座標 */
  const parentRotation = () => {
    const el = boxRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.abs(r.width - el.clientWidth) > 2 && Math.abs(r.width - el.clientWidth) > Math.abs(r.width - el.clientHeight) ? 90 : 0;
  };

  const baseStrings = spec.strings;
  const strings =
    baseStrings && kind === "banjo" && banjoType !== "5"
      ? {
          ...baseStrings,
          top: baseStrings.top.slice(0, 4),
          bottom: baseStrings.bottom.slice(0, 4),
          thickness: baseStrings.thickness.slice(0, 4),
          tones: banjoType === "irish" ? [43, 50, 57, 64] : [48, 55, 59, 62],
          shortFrom: undefined,
        }
      : baseStrings;
  const stringLines =
    strings && shownW > 0
      ? strings.thickness.map((t, i) => {
          const endY = Array.isArray(strings.bottomY) ? strings.bottomY[i] : strings.bottomY;
          const startY = Array.isArray(strings.topY) ? strings.topY[i] : strings.topY;
          const x1 = strings.top[i] * shownW;
          const y1 = startY * shownH;
          const x2 = strings.bottom[i] * shownW;
          const y2 = endY * shownH;
          const skipFret = strings.shortFrom?.index === i ? strings.shortFrom.fret : 0;
          const t0 = skipFret > 0 ? fretPos(skipFret) : 0;
          return {
            i,
            midiOpen: strings.tones?.[i] ?? spec.tuning.open[i] ?? spec.tuning.open[spec.tuning.open.length - 1],
            x1,
            y1,
            x2,
            y2,
            sx: x1 + (x2 - x1) * t0,
            sy: y1 + (y2 - y1) * t0,
            skipFret,
            w: Math.max(1, t * shownW * 0.0014),
          };
        })
      : [];
  type Line = (typeof stringLines)[number];
  const bgLuma = (() => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(spec.bg);
    if (!m) return 0;
    return (0.2126 * parseInt(m[1], 16) + 0.7152 * parseInt(m[2], 16) + 0.0722 * parseInt(m[3], 16)) / 255;
  })();
  /** 淺色背景的樂器：音高較高的一半用鐵灰鋼絲，較低的一半用黃銅銅絲 */
  const lightBg = bgLuma > 0.8;
  const steelIds = new Set(
    [...stringLines]
      .sort((a, b) => b.midiOpen - a.midiOpen || a.i - b.i)
      .slice(0, Math.floor(stringLines.length / 2))
      .map((s) => s.i),
  );
  const stringColor = (i: number) =>
    [1, 3, 6, 8, 10].includes((stringLines[i]?.midiOpen ?? 0) % 12) ? "#2fbf5b" : strings?.colors?.[i] ?? (!lightBg ? "#fff4c8" : steelIds.has(i) ? "#7b8490" : "#b8862b");
  const stringOpacity = lightBg ? 0.95 : 0.75;
  const keyDots = shownW > 0 && spec.keys ? spec.keys.map((k) => ({ ...k, cx: k.x * shownW, cy: k.y * shownH })) : [];
  const keyR = Math.max(9, shownW * 0.0125);
  const labelSize = Math.max(10, shownW * 0.0195);
  /** 讓文字不跟著照片旋轉、翻轉，永遠正立 */
  const upright = (x: number, y: number) => `translate(${x} ${y}) scale(${flipped ? -1 : 1} 1) rotate(${-angle})`;
  const openLabelPos = stringLines.map((s) => {
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
    const isAccidental = [1, 3, 6, 8, 10].includes(s.midiOpen % 12);
    const row = !strings?.stagger ? 0 : strings.accidentalRow && isAccidental ? 2 : s.i % 2;
    const gap = labelSize * 1.1 * [1, 2.2, 3.4][row];
    return { x: s.sx - ((s.x2 - s.x1) / len) * gap, y: s.sy - ((s.y2 - s.y1) / len) * gap };
  });
  const tiltedLabelPos = (() => {
    const tilt = strings?.labelTilt;
    if (!tilt || openLabelPos.length === 0) return openLabelPos;
    const a = (angle * Math.PI) / 180;
    const screenX = (p: { x: number; y: number }) => p.x * Math.cos(a) - p.y * Math.sin(a);
    const pivot = openLabelPos.reduce((best, p) => (screenX(p) < screenX(best) ? p : best), openLabelPos[0]);
    const r = (tilt * Math.PI) / 180;
    return openLabelPos.map((p) => ({
      x: pivot.x + (p.x - pivot.x) * Math.cos(r) - (p.y - pivot.y) * Math.sin(r),
      y: pivot.y + (p.x - pivot.x) * Math.sin(r) + (p.y - pivot.y) * Math.cos(r),
    }));
  })();

  /** 手指點在照片上的位置，換算成照片本身的座標（不受旋轉、翻轉、放大影響） */
  const toLocal = (clientX: number, clientY: number) => {
    const el = photoRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const sx = clientX - (r.left + r.width / 2);
    const sy = clientY - (r.top + r.height / 2);
    const pr = (parentRotation() * Math.PI) / 180;
    const dx = (sx * Math.cos(pr) + sy * Math.sin(pr)) / bodyW;
    const dy = (-sx * Math.sin(pr) + sy * Math.cos(pr)) / bodyH;
    const a = (angle * Math.PI) / 180;
    const x = dx * Math.cos(a) + dy * Math.sin(a);
    const y = -dx * Math.sin(a) + dy * Math.cos(a);
    return { x: (flipped ? -x : x) + shownW / 2, y: y + shownH / 2 };
  };

  const along = (line: Line, p: { x: number; y: number }) => {
    const vx = line.x2 - line.x1;
    const vy = line.y2 - line.y1;
    return ((p.x - line.x1) * vx + (p.y - line.y1) * vy) / (vx * vx + vy * vy);
  };

  const fretAt = (line: Line, p: { x: number; y: number }) => {
    const t = Math.min(0.97, Math.max(0, along(line, p)));
    let best = 0;
    const allowed = strings?.snap ?? Array.from({ length: spec.tuning.frets }, (_, n) => n + 1);
    const posOf = strings?.snap ? fretPos : fretMid;
    for (const f of allowed) if (Math.abs(posOf(f) - t) < Math.abs(posOf(best) - t)) best = f;
    return best;
  };

  const distanceTo = (line: Line, p: { x: number; y: number }) => {
    const t = Math.min(1, Math.max(0, along(line, p)));
    return Math.hypot(p.x - (line.x1 + (line.x2 - line.x1) * t), p.y - (line.y1 + (line.y2 - line.y1) * t));
  };

  const nearest = (p: { x: number; y: number }) => stringLines.reduce((best, l) => (distanceTo(l, p) < distanceTo(best, p) ? l : best), stringLines[0]);

  /** 垂直於弦的方向上，手指離琴枕中心線的位置 */
  const perpOf = (line: Line, p: { x: number; y: number }) => {
    const vx = line.x2 - line.x1;
    const vy = line.y2 - line.y1;
    const len = Math.hypot(vx, vy) || 1;
    return ((p.x - line.x1) * -vy + (p.y - line.y1) * vx) / len;
  };

  const note = (midi: number, duration: number, volume: number) => (onNote ? onNote(midi, duration, volume) : onSound(midi));

  const twin = (stringIndex: number, fret: number, duration: number, volume = 0.75) => {
    if (!strings?.courses || stringIndex >= stringLines.length - 1) return;
    const partner = stringLines[stringIndex % 2 === 0 ? stringIndex + 1 : stringIndex - 1];
    window.setTimeout(() => note(partner.midiOpen + fret, duration, volume), 22);
  };

  const showHint = (text: string) => {
    setHint(text);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(""), 1100);
  };

  const mark = (line: Line, fret: number, p?: { x: number; y: number }) => {
    // 沒有按格的樂器（古箏）把亮點放在手指實際撥到的位置
    const t = spec.tuning.frets === 0 && p ? Math.min(1, Math.max(0, along(line, p))) : strings?.snap ? fretPos(fret) : fretMid(fret);
    setTouch({ x: line.x1 + (line.x2 - line.x1) * t, y: line.y1 + (line.y2 - line.y1) * t, id: Date.now() });
  };

  const startStrike = (e: React.PointerEvent) => {
    const p = toLocal(e.clientX, e.clientY);
    if (!p || stringLines.length === 0) return;
    const line = nearest(p);
    const fret = fretAt(line, p);
    const perp = perpOf(line, p);
    mark(line, fret, p);
    const g: Gesture = {
      pointerId: e.pointerId,
      startedAt: performance.now(),
      string: line.i,
      fret0: fret,
      fretNow: fret,
      crossed: [line.i],
      startPerp: perp,
      anchorPerp: perp,
      dir: 0,
      reversals: 0,
      fired: false,
      timer: 0,
    };
    g.timer = window.setTimeout(() => {
      const cur = gesture.current;
      if (cur !== g || g.fired) return;
      if (g.crossed.length === 1 && g.fretNow === g.fret0 && g.reversals < 2) {
        g.fired = true;
        const midi = stringLines[g.string].midiOpen + g.fret0;
        onPress(midi);
        note(midi, 3, 0.9);
        twin(g.string, g.fret0, 3);
        showHint("長按音");
      }
    }, LONG_PRESS_MS);
    gesture.current = g;
  };

  const moveStrike = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId || g.fired) return;
    const p = toLocal(e.clientX, e.clientY);
    if (!p) return;
    const line = nearest(p);
    if (line.i !== g.crossed[g.crossed.length - 1]) g.crossed.push(line.i);
    g.fretNow = fretAt(stringLines[g.string], p);
    const perp = perpOf(stringLines[g.string], p);
    if (Math.abs(perp - g.anchorPerp) > 4) {
      const dir = Math.sign(perp - g.anchorPerp);
      if (g.dir !== 0 && dir !== g.dir) g.reversals += 1;
      g.dir = dir;
      g.anchorPerp = perp;
    }
    mark(stringLines[g.string], g.fretNow, p);
  };

  const endStrike = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    window.clearTimeout(g.timer);
    gesture.current = null;
    if (g.fired) return;
    const open = stringLines[g.string].midiOpen;
    const midi = open + g.fret0;
    const held = performance.now() - g.startedAt;
    const uniqueCrossed = g.crossed.filter((s, i) => g.crossed.indexOf(s) === i);

    if (g.reversals >= 3) {
      showHint("扭轉音");
      const base = open + g.fretNow;
      for (let n = 0; n < 7; n++) window.setTimeout(() => note(base, 0.3, n % 2 === 0 ? 0.9 : 0.45), n * 75);
      twin(g.string, g.fretNow, 0.8, 0.5);
    } else if (uniqueCrossed.length > 1) {
      showHint("撩撥音");
      uniqueCrossed.forEach((s, n) => {
        const l = stringLines[s];
        window.setTimeout(() => {
          note(l.midiOpen + g.fret0, 1.4, 0.8);
          twin(s, g.fret0, 1.4);
        }, n * 45);
      });
    } else if (g.fretNow !== g.fret0) {
      showHint("滑動音");
      const step = g.fretNow > g.fret0 ? 1 : -1;
      const frets: number[] = [];
      for (let f = g.fret0; f !== g.fretNow + step; f += step) frets.push(f);
      frets.forEach((f, n) =>
        window.setTimeout(() => {
          note(open + f, n === frets.length - 1 ? 1.1 : 0.3, 0.8);
          twin(g.string, f, n === frets.length - 1 ? 1.1 : 0.3);
        }, n * 55),
      );
    } else if (held < STACCATO_MS) {
      showHint("急觸音");
      note(midi, 0.12, 1);
      twin(g.string, g.fret0, 0.12);
    } else {
      showHint("點按音");
      onPress(midi);
      twin(g.string, g.fret0, 1.2);
    }
  };

  const onBoxDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const onString = (e.target as Element).getAttribute("data-hit") === "1";
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: zoom };
      drag.current = null;
      if (gesture.current) {
        window.clearTimeout(gesture.current.timer);
        gesture.current = null;
      }
      return;
    }
    if (onString) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, ox: pan.x, oy: pan.y };
  };

  const onBoxMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(pinch.current.z0 * (d / pinch.current.d0)).toFixed(3))));
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    // 外層轉 90 度時，螢幕的左右上下要換成圖片區的上下左右
    if (parentRotation() === 90) setPan({ x: d.ox + dy, y: d.oy - dx });
    else setPan({ x: d.ox + dx, y: d.oy + dy });
  };

  const onBoxUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    pinch.current = null;
    drag.current = null;
    // 兩指放開其中一指後，剩下的手指從目前位置重新開始拖曳，避免畫面跳動
    const rest = [...pointers.current.values()][0];
    if (rest) drag.current = { px: rest.x, py: rest.y, ox: pan.x, oy: pan.y };
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2">
      {controls && <div className="w-full max-w-full snap-x overflow-x-auto overscroll-x-contain [&>*]:shrink-0">{controls}</div>}
      {kind === "banjo" && (
        <div role="radiogroup" aria-label="班卓琴種類" className="flex w-full gap-1">
          {(
            [
              ["5", "5弦班卓琴"],
              ["irish", "愛爾蘭4弦"],
              ["jazz", "爵士4弦"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={banjoType === id}
              onClick={() => setBanjoType(id)}
              className={`flex-1 rounded-full px-3 py-2 text-sm font-medium ring-1 ring-border active:scale-95 ${
                banjoType === id ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div
        ref={boxRef}
        className="relative min-h-0 w-full flex-1 touch-none select-none overflow-hidden rounded-xl ring-1 ring-border"
        style={{ cursor: "grab", backgroundColor: spec.bg }}
        onPointerDown={onBoxDown}
        onPointerMove={onBoxMove}
        onPointerUp={onBoxUp}
        onPointerCancel={onBoxUp}
      >
        {failed && (
          <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground">
            {`找不到「${spec.label}」的照片檔：${spec.src}`}
          </p>
        )}
        <div
          ref={photoRef}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: shownW || undefined,
            height: shownH || undefined,
            opacity: fit ? 1 : 0,
            transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${bodyW}, ${bodyH}) rotate(${angle}deg) scaleX(${flipped ? -1 : 1})`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoSrc}
  referrerPolicy="no-referrer"
            alt={`${spec.label}的真實樣貌`}
            draggable={false}
            onLoad={(e) => {
              const size = { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight };
              setNatural(size);
              if (usingRemote) {
                setRemoteSize(size);
                if (localSize.w > 0 && ratioDiffers(size, localSize)) setRemoteRejected(true);
              }
            }}
            onError={() => {
              if (usingRemote) setRemoteFailed(true);
              else if (attempt === 0) setAttempt(1);
              else setFailed(true);
            }}
            style={{
              width: "100%",
              height: "100%",
              maxWidth: "none",
              filter: strings?.photoFilter ?? "brightness(1.1) saturate(1.3) contrast(1.06)",
              WebkitMaskImage: EDGE_FADE,
              maskImage: EDGE_FADE,
              WebkitMaskComposite: "source-in",
              maskComposite: "intersect",
            }}
          />
          {usingRemote && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={spec.src}
              alt=""
              aria-hidden="true"
              className="hidden"
              onLoad={(e) => {
                const size = { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight };
                setLocalSize(size);
                if (remoteSize.w > 0 && ratioDiffers(remoteSize, size)) setRemoteRejected(true);
              }}
            />
          )}
          {overlay && spec.overlay && shownW > 0 && (
            <div
              className="absolute"
              style={{
                left: spec.overlay.x * shownW,
                top: spec.overlay.y * shownH,
                width: spec.overlay.w * shownW,
                height: spec.overlay.h * shownH,
                transform: `rotate(${-spec.angle}deg)`,
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {overlay}
            </div>
          )}
          {(stringLines.length > 0 || keyDots.length > 0) && (
            <svg
              className="absolute inset-0"
              width={shownW}
              height={shownH}
              viewBox={`0 0 ${shownW} ${shownH}`}
              onPointerMove={(e) => {
                const d = keyDrag.current;
                if (!d || d.id !== e.pointerId) return;
                const hit = document.elementFromPoint(e.clientX, e.clientY)?.getAttribute("data-midi");
                if (hit === null || hit === undefined) return;
                const midi = Number(hit);
                if (midi === d.midi) return;
                d.midi = midi;
                setLit(midi);
                window.clearTimeout(litTimer.current);
                litTimer.current = window.setTimeout(() => setLit(null), 260);
                onPress(midi);
              }}
              onPointerUp={(e) => {
                if (keyDrag.current?.id === e.pointerId) keyDrag.current = null;
              }}
              onPointerCancel={(e) => {
                if (keyDrag.current?.id === e.pointerId) keyDrag.current = null;
              }}
              role="group" aria-label={`${spec.label}的${keyDots.length > 0 ? "按鍵" : "弦"}`}>
              {stringLines.map((s) => (
                <line key={`v-${s.i}`} x1={s.sx} y1={s.sy} x2={s.x2} y2={s.y2} stroke={stringColor(s.i)} strokeOpacity={stringOpacity} strokeWidth={s.w} strokeLinecap="round" pointerEvents="none" />
              ))}
              {strings?.tail &&
                stringLines.map((s) => (
                  <line key={`tail-${s.i}`} x1={s.x2} y1={s.y2} x2={strings.tail!.x[s.i] * shownW} y2={(Array.isArray(strings.tail!.y) ? strings.tail!.y[s.i] : strings.tail!.y) * shownH} stroke={stringColor(s.i)} strokeOpacity={stringOpacity} strokeWidth={s.w} strokeLinecap="round" pointerEvents="none" />
                ))}
  {strings?.lead &&
  stringLines.map((s) => (
  <line key={`lead-${s.i}`} x1={strings.lead!.x[s.i] * shownW} y1={strings.lead!.y[s.i] * shownH} x2={s.x1} y2={s.y1} stroke={stringColor(s.i)} strokeOpacity={stringOpacity} strokeWidth={s.w} strokeLinecap="round" pointerEvents="none" />
  ))}
  {strings?.saddle && (
  <rect x={(strings.saddle.x - strings.saddle.w / 2) * shownW} y={(strings.saddle.y - strings.saddle.h / 2) * shownH} width={strings.saddle.w * shownW} height={strings.saddle.h * shownH} rx={2} fill="#f5f2ea" stroke="#9a9588" strokeWidth={1} pointerEvents="none" />
  )}
  {strings?.snap &&
  stringLines.map((s) =>
                  strings.snap!.slice(1).map((f) => {
                    const t = fretPos(f);
                    const x = s.x1 + (s.x2 - s.x1) * t;
                    const y = s.y1 + (s.y2 - s.y1) * t;
                    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
                    const half = shownW * 0.012;
                    const px = (-(s.y2 - s.y1) / len) * half;
                    const py = ((s.x2 - s.x1) / len) * half;
                    return (
                      <g key={`dm-${s.i}-${f}`} pointerEvents="none" aria-hidden="true">
                        {strings.ticks && <line x1={x - px} y1={y - py} x2={x + px} y2={y + py} stroke="#ffffff" strokeWidth={1.5} />}
                        <g transform={upright(x, y - labelSize * 1.2 * (strings.labelScale ?? 1))}>
                          <text textAnchor="middle" dominantBaseline="central" fontSize={labelSize * 0.9 * (strings.labelScale ?? 1)} fontWeight={700} fill="#ffffff" stroke="#000000" strokeWidth={3} paintOrder="stroke">
                            {jianpuOf(s.midiOpen + f)}
                          </text>
                        </g>
                      </g>
                    );
                  }),
                )}
              {!strings?.snap &&
                spec.tuning.frets > 0 &&
                stringLines.map((s) => {
                  return (
                    <g key={`fl-${s.i}`} pointerEvents="none" aria-hidden="true">
                      {Array.from({ length: spec.tuning!.frets }, (_, n) => n + 1).filter((f) => f > s.skipFret).map((f) => {
                        const t = fretMid(f);
                        return (
                          <g key={f} transform={upright(s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t)}>
                            <text textAnchor="middle" dominantBaseline="central" fontSize={labelSize * 0.55 * (strings?.fretLabelScale ?? 1)} fontWeight={700} fill="#ffffff" stroke="#000000" strokeWidth={2} paintOrder="stroke">
                              {jianpuOf(s.midiOpen + f)}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              {stringLines.map((s) => {
                // 成對的弦只標一次音名，避免擠在一起
                if (!strings?.labelAll && s.i > 0 && stringLines[s.i - 1].midiOpen === s.midiOpen) return null;
                const { x, y } = tiltedLabelPos[s.i];
                const many = stringLines.length > 8;
                return (
                  <g key={`n-${s.i}`} transform={upright(x, y)} pointerEvents="none" aria-hidden="true">
                    <text textAnchor="middle" dominantBaseline="central" fontSize={labelSize * (strings?.labelScale ?? 1)} fontWeight={700} fill="#ffffff" stroke="#000000" strokeWidth={3} paintOrder="stroke">
                      {jianpuOf(s.midiOpen)}
                    </text>
                    {!many && (
                      <text y={labelSize * 1.1} textAnchor="middle" dominantBaseline="central" fontSize={labelSize * 0.75} fontWeight={600} fill="#fff4c8" stroke="#000000" strokeWidth={2.5} paintOrder="stroke">
                        {letterOf(s.midiOpen)}
                      </text>
                    )}
                  </g>
                );
              })}
              {keyDots
                .filter((k) => k.w)
                .map((k) => {
                  const rw = (k.w ?? 0) * shownW;
                  const rh = (k.h ?? 0) * shownH;
                  const isTarget = targetMidi === k.midi;
                  const isLit = lit === k.midi;
                  const fontSize = Math.max(8, Math.min(rw * 0.65, rh * 0.65, shownW * 0.036)) * (spec.labelScale ?? 1);
                  const isPiano = spec.src === "/D01.jpg";
                  const showLabel = isTarget || !isPiano || rw >= 11 || k.midi % 12 === 0;
                  return (
                    <g key={`p-${k.midi}`}>
                      <rect
                        data-hit="1"
                        data-midi={k.midi}
                        x={k.cx - rw / 2}
                        y={k.cy - rh / 2}
                        width={rw}
                        height={rh}
                        transform={k.r ? `rotate(${k.r} ${k.cx} ${k.cy})` : undefined}
                        fill={isLit ? "#f59e0b" : isTarget ? "#22c55e" : "transparent"}
                        fillOpacity={isLit ? 0.55 : isTarget ? 0.4 : 1}
                        stroke={isTarget ? "#22c55e" : k.r ? "rgba(255,255,255,0.85)" : k.black ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)"}
                        strokeWidth={isTarget ? 2 : 1}
                        style={{ cursor: "pointer" }}
                        onPointerDown={(e) => {
                          if (pointers.current.size >= 2) return;
                          e.stopPropagation();
                          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                          keyDrag.current = { id: e.pointerId, midi: k.midi };
                          setLit(k.midi);
                          window.clearTimeout(litTimer.current);
                          litTimer.current = window.setTimeout(() => setLit(null), 260);
                          onPress(k.midi);
                        }}
                        onPointerUp={(e) => pointers.current.delete(e.pointerId)}
                        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
                      />
                      {showLabel && (
                        <g transform={upright(k.cx, isPiano && !k.black ? k.cy + rh * 0.3 : k.cy)} pointerEvents="none" aria-hidden="true">
                          <text textAnchor="middle" dominantBaseline="central" fontSize={fontSize} fontWeight={700} fill={k.black || !isPiano ? "#ffffff" : "#111111"} stroke={k.black || !isPiano ? "#000000" : "#ffffff"} strokeWidth={2.5} paintOrder="stroke">
                            {jianpuOf(k.midi)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              {keyDots.filter((k) => !k.w).map((k) => (
                <g key={`k-${k.midi}-${k.black ? "b" : "w"}`}>
                  <circle
                    data-hit="1"
                    data-midi={k.midi}
                    cx={k.cx}
                    cy={k.cy}
                    r={k.black ? keyR * 0.85 : keyR}
                    fill={k.black ? "#161616" : "#fafafa"}
                    stroke={targetMidi === k.midi ? "#22c55e" : k.black ? "#f5f5f5" : "#333333"}
                    strokeWidth={targetMidi === k.midi ? 4 : 1.5}
                    style={{ cursor: "pointer" }}
                    onPointerDown={(e) => {
                      if (pointers.current.size >= 2) return;
                      e.stopPropagation();
                      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                      keyDrag.current = { id: e.pointerId, midi: k.midi };
                      setTouch({ x: k.cx, y: k.cy, id: Date.now() });
                      onPress(k.midi);
                    }}
                    onPointerUp={(e) => pointers.current.delete(e.pointerId)}
                    onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
                  />
                  <g transform={upright(k.cx, k.cy)} pointerEvents="none" aria-hidden="true">
                    <text textAnchor="middle" dominantBaseline="central" fontSize={keyR * (k.black ? 0.9 : 1)} fontWeight={700} fill={k.black ? "#ffffff" : "#111111"}>
                      {jianpuOf(k.midi)}
                    </text>
                  </g>
                </g>
              ))}
              {targetMidi !== undefined &&
                stringLines.flatMap((s) =>
                  Array.from({ length: spec.tuning.frets + 1 }, (_, f) => f)
                    .filter((f) => s.midiOpen + f === targetMidi)
                    .map((f) => (
                      <circle
                        key={`t-${s.i}-${f}`}
                        cx={s.x1 + (s.x2 - s.x1) * fretPos(f)}
                        cy={s.y1 + (s.y2 - s.y1) * fretPos(f)}
                        r={Math.max(7, shownW * 0.014)}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth={3}
                        pointerEvents="none"
                      />
                    )),
                )}
              {touch && <circle key={touch.id} cx={touch.x} cy={touch.y} r={Math.max(6, shownW * 0.011)} fill="#f59e0b" fillOpacity={0.85} pointerEvents="none" />}
              {stringLines.map((s) => (
                <line
                  key={`h-${s.i}`}
                  data-hit="1"
                  x1={s.sx}
                  y1={s.sy}
                  x2={s.x2}
                  y2={s.y2}
                  stroke="transparent"
                  strokeWidth={Math.max(22, shownW * 0.03)}
                  strokeLinecap="round"
                  pointerEvents="stroke"
                  style={{ cursor: "pointer" }}
                  onPointerDown={(e) => {
                    if (pointers.current.size >= 2) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    startStrike(e);
                  }}
                  onPointerMove={moveStrike}
                  onPointerUp={endStrike}
                  onPointerCancel={endStrike}
                />
              ))}
            </svg>
          )}
        </div>
        {hint && (
          <p className="pointer-events-none absolute left-2 top-2 rounded-full bg-foreground/80 px-3 py-1 text-sm font-medium text-background" role="status">
            {hint}
          </p>
        )}
      </div>
      <div
        className="flex w-full snap-x gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:thin]"
        role="toolbar"
        aria-label="照片與弦線調整"
      >
        <button type="button" className={btn} aria-label="放大照片" onClick={() => changeZoom(ZOOM_STEP)}>
          <ZoomIn className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="縮小照片" onClick={() => changeZoom(-ZOOM_STEP)}>
          <ZoomOut className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="循環放大（到最大後回到原大小）" onClick={cycleZoom}>
          <Maximize2 className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="寬度加大（琴體與弦線一起）" onClick={() => changeBodyW(BODY_STEP)}>
          {"寬+"}
        </button>
        <button type="button" className={btn} aria-label="寬度縮小（琴體與弦線一起）" onClick={() => changeBodyW(-BODY_STEP)}>
          {"寬-"}
        </button>
        <button type="button" className={btn} aria-label="高度加大（琴體與弦線一起）" onClick={() => changeBodyH(BODY_STEP_H)}>
          {"高+"}
        </button>
        <button type="button" className={btn} aria-label="高度縮小（琴體與弦線一起）" onClick={() => changeBodyH(-BODY_STEP_H)}>
          {"高-"}
        </button>
        <button type="button" className={btn} aria-label="逆時針轉 90 度" onClick={() => nudge(-90)}>
          <RotateCcw className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="順時針轉 90 度" onClick={() => nudge(90)}>
          <RotateCw className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="逆時針微調 1 度" onClick={() => nudge(-1)}>
          {"-1°"}
        </button>
        <button type="button" className={btn} aria-label="順時針微調 1 度" onClick={() => nudge(1)}>
          {"+1°"}
        </button>
        <button type="button" className={btn} aria-label="左右翻轉" onClick={() => setFlipped((f) => !f)}>
          <FlipHorizontal2 className="size-4" aria-hidden="true" />
        </button>
        <button type="button" className={btn} aria-label="還原" onClick={reset}>
          <Undo2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
