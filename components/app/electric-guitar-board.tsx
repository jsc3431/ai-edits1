"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const GUITAR_ASPECT = 1560 / 560;
// 一開始對準指板中段，玩家可以自己縮放與移動
export const GUITAR_FOCUS = { x: 0.34, y: 0.5 };
export const GUITAR_DEFAULT_ZOOM = 4;

const OPEN = [64, 59, 55, 50, 45, 40];
const FRETS = 12;
const NUT_X = 300;
const SCALE = 1060;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 1062;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fretX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const stringY = (i: number, x: number) => lerp(243 + 14.8 * i, 225 + 22 * i, (x - NUT_X) / SCALE);
const boardTop = (x: number) => lerp(238, 226, (x - NUT_X) / (BOARD_END - NUT_X));
const boardBottom = (x: number) => lerp(322, 334, (x - NUT_X) / (BOARD_END - NUT_X));
const rowEdge = (k: number, x: number) => (k === 0 ? boardTop(x) : k === 6 ? boardBottom(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);
const headTop = (x: number) => (x >= 200 ? 230 + (x - 200) * 0.06 : 230 - (200 - x) * 0.11);
const postX = (i: number) => 110 + i * 28;
const postY = (i: number) => 250 + i * 3;

const BODY_PATH =
  "M936 198 C950 140 1000 92 1090 92 C1150 92 1170 138 1215 138 C1270 138 1320 62 1400 62 C1470 62 1508 130 1508 280 C1508 430 1470 498 1400 498 C1320 498 1270 422 1215 422 C1170 422 1150 468 1090 468 C1000 468 960 420 950 362 Z";
const GUARD_PATH =
  "M1062 238 L1100 236 C1140 200 1190 190 1250 200 C1300 190 1330 200 1332 240 L1340 320 C1330 350 1300 372 1250 364 C1200 396 1130 396 1090 372 L1062 345 Z";
const HEAD_PATH = "M300 236 L200 230 C160 224 100 212 70 226 C46 240 54 266 78 280 C112 300 170 310 215 314 L300 324 Z";

const STRING_WIDTH = [1, 1.3, 1.7, 2.2, 2.8, 3.4];
const MARKERS = [3, 5, 7, 9, 15, 17, 19, 21];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function ElectricGuitarBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: FRETS + 1 }, (_, f) => {
      const xl = f === 0 ? 232 : fretX(f - 1);
      const xr = f === 0 ? NUT_X - 3 : fretX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  return (
    <div
      className="absolute inset-0 touch-none select-none"
      {...bind}
    >
      <svg viewBox="0 0 1560 560" className="size-full" role="group" aria-label="電吉他指板，點格子彈出該弦該格的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="eg-burst" cx="1230" cy="280" r="360" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#f6bd45" />
            <stop offset="0.42" stopColor="#dd7422" />
            <stop offset="0.78" stopColor="#8e1d12" />
            <stop offset="1" stopColor="#2b0806" />
          </radialGradient>
          <linearGradient id="eg-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.06" />
            <stop offset="1" stopColor="#000" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="eg-maple" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efd09a" />
            <stop offset="0.5" stopColor="#d6a965" />
            <stop offset="1" stopColor="#b9853f" />
          </linearGradient>
          <linearGradient id="eg-rosewood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3420" />
            <stop offset="0.5" stopColor="#3a2013" />
            <stop offset="1" stopColor="#25130b" />
          </linearGradient>
          <linearGradient id="eg-guard" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fdfaf2" />
            <stop offset="1" stopColor="#d6d0bf" />
          </linearGradient>
          <linearGradient id="eg-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f7fa" />
            <stop offset="0.5" stopColor="#a9b2bc" />
            <stop offset="1" stopColor="#6c7580" />
          </linearGradient>
          <radialGradient id="eg-knob" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fffdf3" />
            <stop offset="1" stopColor="#bfb79c" />
          </radialGradient>
          <filter id="eg-soft" x="-10%" y="-20%" width="120%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.5" />
          </filter>
          <path id="eg-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="1230" cy="530" rx="360" ry="16" fill="#000" opacity="0.22" />

        {[18, 15, 12, 9, 6, 3].map((k, i) => (
          <use key={k} href="#eg-body" fill={["#1f0504", "#2e0a06", "#400f08", "#55160b", "#6e2010", "#872b14"][i]} stroke="#1d0604" strokeWidth="2" transform={`translate(0 ${-k})`} pointerEvents="none" />
        ))}
        <use href="#eg-body" fill="#000" opacity="0.28" transform="translate(6 12)" />
        <use href="#eg-body" fill="url(#eg-burst)" stroke="#1d0604" strokeWidth="4" />
        <use href="#eg-body" fill="url(#eg-gloss)" />
        <use href="#eg-body" fill="none" stroke="#ffe6a8" strokeOpacity="0.28" strokeWidth="3" transform="translate(-2 -2)" />

        <path d={GUARD_PATH} fill="url(#eg-guard)" stroke="#a8a291" strokeWidth="2" />
        {[1110, 1185, 1265].map((x, i) => (
          <g key={x} transform={i === 2 ? `rotate(-4 ${x} 280)` : undefined}>
            <rect x={x - 14} y="214" width="28" height="132" rx="12" fill="#efe6cf" stroke="#9c9276" strokeWidth="1.5" />
            {OPEN.map((_, s) => (
              <circle key={s} cx={x} cy={stringY(s, x)} r="3.6" fill="url(#eg-metal)" stroke="#555" strokeWidth="0.6" />
            ))}
          </g>
        ))}

        <rect x="1338" y="210" width="46" height="140" rx="5" fill="url(#eg-metal)" stroke="#59616b" strokeWidth="1.5" />
        {OPEN.map((_, s) => (
          <g key={s}>
            <rect x="1344" y={stringY(s, BRIDGE_X) - 5} width="34" height="10" rx="3" fill="#d7dde3" stroke="#6b737d" strokeWidth="0.8" />
            <circle cx="1348" cy={stringY(s, BRIDGE_X)} r="1.8" fill="#4a525b" />
          </g>
        ))}
        <path d="M1384 300 L1470 392" stroke="url(#eg-metal)" strokeWidth="7" strokeLinecap="round" />
        <circle cx="1474" cy="396" r="9" fill="#17191c" />

        <rect x="1215" y="398" width="66" height="10" rx="5" fill="#16181b" />
        <rect x="1236" y="392" width="12" height="22" rx="4" fill="#efe6cf" stroke="#9c9276" strokeWidth="1" />
        {[
          [1292, 432],
          [1346, 454],
          [1400, 472],
        ].map(([cx, cy]) => (
          <g key={cx}>
            <circle cx={cx} cy={cy} r="20" fill="url(#eg-knob)" stroke="#8e8570" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r="12" fill="none" stroke="#a79e84" strokeWidth="1" />
            <line x1={cx} y1={cy} x2={cx} y2={cy - 17} stroke="#6b6450" strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
        <circle cx="1500" cy="280" r="7" fill="url(#eg-metal)" stroke="#59616b" strokeWidth="1" />

        {[9, 7, 5, 3].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={`${NUT_X},232 ${BOARD_END},220 ${BOARD_END},340 ${NUT_X},328`} fill={["#4a2f12", "#6b4520", "#8a5f2b", "#a67a3e"][i]} />
            <path d={HEAD_PATH} fill={["#4a2f12", "#6b4520", "#8a5f2b", "#a67a3e"][i]} />
          </g>
        ))}
        <polygon points={`${NUT_X},232 ${BOARD_END},220 ${BOARD_END},340 ${NUT_X},328`} fill="#000" opacity="0.3" transform="translate(0 6)" />
        <path d={HEAD_PATH} fill="#000" opacity="0.3" transform="translate(0 6)" />
        <polygon points={`${NUT_X},232 ${BOARD_END},220 ${BOARD_END},340 ${NUT_X},328`} fill="url(#eg-maple)" />
        <path d={HEAD_PATH} fill="url(#eg-maple)" stroke="#8a5f2b" strokeWidth="2" />
        <polygon points={`${NUT_X},238 ${BOARD_END},226 ${BOARD_END},334 ${NUT_X},322`} fill="url(#eg-rosewood)" />
        <polygon points={`${NUT_X},238 ${BOARD_END},226 ${BOARD_END},234 ${NUT_X},246`} fill="#fff" opacity="0.08" />
        <path d="M120 270 C170 276 230 280 262 284" stroke="#6b4420" strokeWidth="1.5" fill="none" opacity="0.35" />

        {OPEN.map((_, i) => (
          <g key={i}>
            <rect x={postX(i) - 2.5} y={headTop(postX(i)) - 14} width="5" height="14" rx="2" fill="url(#eg-metal)" stroke="#59616b" strokeWidth="0.8" pointerEvents="none" />
            <ellipse cx={postX(i)} cy={headTop(postX(i)) - 20} rx="11" ry="6.5" fill="url(#eg-metal)" stroke="#3f464e" strokeWidth="1.2" pointerEvents="none" />
            <ellipse cx={postX(i) - 2} cy={headTop(postX(i)) - 21.5} rx="6" ry="2.4" fill="#fff" opacity="0.55" pointerEvents="none" />
            <circle cx={postX(i)} cy={postY(i)} r="8" fill="url(#eg-metal)" stroke="#4a525b" strokeWidth="1.2" />
            <circle cx={postX(i)} cy={postY(i)} r="3" fill="#2b2f35" />
          </g>
        ))}

        {Array.from({ length: 21 }, (_, n) => {
          const x = fretX(n + 1);
          return (
            <g key={n}>
              <line x1={x} y1={boardTop(x)} x2={x} y2={boardBottom(x)} stroke="#1a0e08" strokeWidth="4.2" opacity="0.5" />
              <line x1={x} y1={boardTop(x)} x2={x} y2={boardBottom(x)} stroke="#d9dee4" strokeWidth="2.6" />
            </g>
          );
        })}
        <rect x={NUT_X - 5} y="233" width="8" height="94" rx="2" fill="#f1ecd9" stroke="#a49c82" strokeWidth="1" />
        {MARKERS.map((n) => {
          const x = (fretX(n - 1) + fretX(n)) / 2;
          return <circle key={n} cx={x} cy={(boardTop(x) + boardBottom(x)) / 2} r="5.5" fill="#f3efe2" opacity="0.92" />;
        })}
        {[1 / 3, 2 / 3].map((t) => {
          const x = (fretX(11) + fretX(12)) / 2;
          return <circle key={t} cx={x} cy={lerp(boardTop(x), boardBottom(x), t)} r="5.5" fill="#f3efe2" opacity="0.92" />;
        })}

        {OPEN.map((_, s) => (
          <polyline
            key={`shadow-${s}`}
            points={`${postX(s)},${postY(s) + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2}`}
            fill="none"
            stroke="#000"
            strokeOpacity="0.4"
            strokeWidth={STRING_WIDTH[s]}
            pointerEvents="none"
          />
        ))}
        {OPEN.map((_, s) => (
          <polyline
            key={s}
            points={`${postX(s)},${postY(s)} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)}`}
            fill="none"
            stroke={s >= 3 ? "#cfa766" : "#e4e9ee"}
            strokeWidth={STRING_WIDTH[s]}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        ))}

        {pads.map((p) => {
          const lit = active.includes(p.id);
          const label = degreeLabel(p.midi);
          return (
            <g key={p.id}>
              <polygon
                data-pad={p.id}
                role="button"
                tabIndex={0}
                aria-label={`第${p.s + 1}弦 第${p.f}格 ${label ?? ""}`}
                points={p.points}
                fill={lit ? "rgba(255,225,140,0.5)" : "transparent"}
                onKeyDown={keyboard(p.id)}
                onContextMenu={(e) => e.preventDefault()}
                className="outline-none focus-visible:stroke-[#ffd36a] focus-visible:stroke-2"
              />
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="7.5" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.7} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#1a0e08" strokeWidth="2.2">
                  {label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
