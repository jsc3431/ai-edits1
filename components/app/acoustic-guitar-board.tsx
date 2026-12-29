"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const ACOUSTIC_ASPECT = 1600 / 720;
export const ACOUSTIC_FOCUS = { x: 0.31, y: 0.5 };
export const ACOUSTIC_DEFAULT_ZOOM = 3;

const OPEN = [64, 59, 55, 50, 45, 40];
const FRETS = 12;
const CY = 360;
const NUT_X = 245;
const SCALE = 998;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 945;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fretX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(9.6, 22, Math.max(0, (x - NUT_X) / SCALE));
const stringY = (i: number, x: number) => CY + (i - 2.5) * spread(x);
const halfWidth = (x: number) => lerp(30, 50, Math.min(1, Math.max(0, (x - NUT_X) / (BOARD_END - NUT_X))));
const boardTop = (x: number) => CY - halfWidth(x);
const boardBottom = (x: number) => CY + halfWidth(x);
const rowEdge = (k: number, x: number) => (k === 0 ? boardTop(x) : k === 6 ? boardBottom(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);

const PEG_X = [190, 140, 90];
const headEdgeTop = (x: number) => 300 + (x - 100) * 0.17;
const pegPoint = (s: number) => {
  const x = s < 3 ? PEG_X[s] : PEG_X[5 - s];
  const y = headEdgeTop(x);
  return { x, y: s < 3 ? y : 720 - y, up: s < 3 };
};

// 照 Gibson SJ-200 照片的比例：琴身約佔全長一半，寬度約為長度的 0.8
const BODY_PATH =
  "M787 312 C830 308 870 135 970 135 C1030 135 1060 155 1090 158 C1130 160 1180 52 1380 52 C1500 52 1580 150 1580 360 C1580 570 1500 668 1380 668 C1180 668 1130 560 1090 562 C1060 565 1030 585 970 585 C870 585 830 412 787 408 Z";
const HEAD_PATH =
  "M245 330 C200 328 150 316 100 300 C70 290 44 296 28 312 C18 324 20 342 22 360 C20 378 18 396 28 408 C44 424 70 430 100 420 C150 404 200 392 245 390 Z";
const PICKGUARD_PATH = "M960 300 C975 235 1030 190 1100 185 C1160 182 1215 205 1235 255 C1200 300 1160 318 1120 330 C1080 342 1030 345 960 300 Z";
const FLOWERS = [
  [1010, 252],
  [1070, 222],
  [1130, 232],
  [1190, 254],
];

const STRING_WIDTH = [1, 1.3, 1.7, 2.2, 2.8, 3.4];
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19];
const LOTUS = "M-1 0.6 L-1 -0.1 L-0.5 0.2 L0 -0.8 L0.5 0.2 L1 -0.1 L1 0.6 Z";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function AcousticGuitarBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: FRETS + 1 }, (_, f) => {
      const xl = f === 0 ? 150 : fretX(f - 1);
      const xr = f === 0 ? NUT_X - 3 : fretX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  const boardPoints = `${NUT_X},${boardTop(NUT_X)} ${BOARD_END},${boardTop(BOARD_END)} ${BOARD_END},${boardBottom(BOARD_END)} ${NUT_X},${boardBottom(NUT_X)}`;

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1600 720" className="size-full" role="group" aria-label="木吉他指板，點格子彈出該弦該格的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="ag-top" cx="1180" cy="360" r="520" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#f3d796" />
            <stop offset="0.6" stopColor="#e2b266" />
            <stop offset="0.9" stopColor="#bf8238" />
            <stop offset="1" stopColor="#7a4a1c" />
          </radialGradient>
          <linearGradient id="ag-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="1" stopColor="#000" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="ag-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c58b52" />
            <stop offset="1" stopColor="#7a4626" />
          </linearGradient>
          <linearGradient id="ag-rosewood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4d2c1a" />
            <stop offset="0.5" stopColor="#331c10" />
            <stop offset="1" stopColor="#1f0f08" />
          </linearGradient>
          <linearGradient id="ag-blue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#274aa8" />
            <stop offset="0.5" stopColor="#14307a" />
            <stop offset="1" stopColor="#0a1c4e" />
          </linearGradient>
          <linearGradient id="ag-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6e4a5" />
            <stop offset="0.5" stopColor="#c9a24a" />
            <stop offset="1" stopColor="#8a6a22" />
          </linearGradient>
          <linearGradient id="ag-guard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a8341c" />
            <stop offset="0.45" stopColor="#7a1d0e" />
            <stop offset="0.75" stopColor="#c4502a" />
            <stop offset="1" stopColor="#4a0e06" />
          </linearGradient>
          <radialGradient id="ag-hole" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#1a0d06" />
            <stop offset="1" stopColor="#000" />
          </radialGradient>
          <path id="ag-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="1180" cy="700" rx="420" ry="12" fill="#000" opacity="0.22" />

        {[21, 18, 15, 12, 9, 6, 3].map((k, i) => (
          <use key={k} href="#ag-body" fill={["#4a2a10", "#5e3714", "#74441a", "#8c5421", "#a46828", "#bb7d33", "#cf9142"][i]} stroke="#3a1c08" strokeWidth="2" transform={`translate(0 ${-k})`} pointerEvents="none" />
        ))}
        <use href="#ag-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#ag-body" fill="url(#ag-top)" stroke="#2a1208" strokeWidth="4" />
        <use href="#ag-body" fill="url(#ag-gloss)" />
        <use href="#ag-body" fill="none" stroke="#f6ecc8" strokeWidth="6" opacity="0.7" strokeLinejoin="round" />
        <use href="#ag-body" fill="none" stroke="#2a1208" strokeWidth="2" opacity="0.8" />

        <circle cx="1001" cy={CY} r="93" fill="#2a1208" />
        <circle cx="1001" cy={CY} r="89" fill="#f1e2b8" />
        <circle cx="1001" cy={CY} r="84" fill="#2a1208" />
        <circle cx="1001" cy={CY} r="80" fill="url(#ag-hole)" />
        <ellipse cx="974" cy="372" rx="16" ry="24" fill="#c9c2ac" opacity="0.75" />

        <path d={PICKGUARD_PATH} fill="url(#ag-guard)" stroke="#1a0802" strokeWidth="1.5" />
        {FLOWERS.map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="13" fill="#f1e2b8" opacity="0.85" />
            <circle cx={x} cy={y} r="5" fill="#d8a23c" />
          </g>
        ))}

        <rect x="1220" y="232" width="50" height="256" rx="24" fill="#000" opacity="0.28" transform="translate(3 5)" />
        <rect x="1220" y="232" width="50" height="256" rx="24" fill="url(#ag-rosewood)" stroke="#120804" strokeWidth="1.5" />
        <rect x="1235" y="246" width="7" height="228" rx="3" fill="#f6f0dd" stroke="#a49c82" strokeWidth="0.8" />
        {OPEN.map((_, s) => (
          <circle key={s} cx={1257} cy={stringY(s, BRIDGE_X)} r="3.8" fill="#f1e2b8" stroke="#8a826a" strokeWidth="0.8" />
        ))}

        {[10, 8, 6, 4, 2].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={boardPoints} fill={["#3a1d0c", "#52290f", "#6b3615", "#86471e", "#a15c2b"][i]} />
            <path d={HEAD_PATH} fill={["#050c22", "#08163a", "#0c2058", "#122a72", "#1a3790"][i]} />
          </g>
        ))}
        <polygon points={boardPoints} fill="#000" opacity="0.3" transform="translate(0 6)" />
        <path d={HEAD_PATH} fill="#000" opacity="0.3" transform="translate(0 6)" />
        <polygon points={`${NUT_X},${CY - 34} 800,${CY - 52} 800,${CY + 52} ${NUT_X},${CY + 34}`} fill="url(#ag-neck)" />
        <path d={HEAD_PATH} fill="url(#ag-blue)" stroke="#e8dcb4" strokeWidth="3" />
        <path d={LOTUS} transform={`translate(130 ${CY}) rotate(-90) scale(24)`} fill="#e8dcb4" opacity="0.9" pointerEvents="none" />
        <polygon points={boardPoints} fill="url(#ag-rosewood)" />
        <polygon points={`${NUT_X},${boardTop(NUT_X)} ${BOARD_END},${boardTop(BOARD_END)} ${BOARD_END},${boardTop(BOARD_END) + 8} ${NUT_X},${boardTop(NUT_X) + 6}`} fill="#fff" opacity="0.07" />

        {OPEN.map((_, s) => {
          const p = pegPoint(s);
          const dir = p.up ? -1 : 1;
          return (
            <g key={s}>
              <rect x={p.x - 5} y={p.up ? p.y - 22 : p.y + 8} width="10" height="14" rx="2" fill="url(#ag-metal)" stroke="#6b5018" strokeWidth="0.8" />
              <ellipse cx={p.x} cy={p.y + dir * 28} rx="9" ry="12" fill="url(#ag-metal)" stroke="#6b5018" strokeWidth="1" />
              <circle cx={p.x} cy={p.y} r="6.5" fill="url(#ag-metal)" stroke="#6b5018" strokeWidth="1" />
              <circle cx={p.x} cy={p.y} r="2.4" fill="#2b2418" />
            </g>
          );
        })}

        {Array.from({ length: 20 }, (_, n) => {
          const x = fretX(n + 1);
          return (
            <g key={n}>
              <line x1={x} y1={boardTop(x)} x2={x} y2={boardBottom(x)} stroke="#120804" strokeWidth="3.6" opacity="0.5" />
              <line x1={x} y1={boardTop(x)} x2={x} y2={boardBottom(x)} stroke="#d9dee4" strokeWidth="2.2" />
            </g>
          );
        })}
        <rect x={NUT_X - 5} y={boardTop(NUT_X) + 1} width="8" height={boardBottom(NUT_X) - boardTop(NUT_X) - 2} rx="2" fill="#f1ecd9" stroke="#a49c82" strokeWidth="1" />
        {MARKERS.map((n) => {
          const x = (fretX(n - 1) + fretX(n)) / 2;
          const s = Math.min(15, (fretX(n) - fretX(n - 1)) * 0.45);
          return <path key={n} d={LOTUS} transform={`translate(${x} ${CY}) rotate(-90) scale(${s})`} fill="#f3efe2" stroke="#9aa58f" strokeWidth="0.06" opacity="0.95" pointerEvents="none" />;
        })}

        {OPEN.map((_, s) => {
          const p = pegPoint(s);
          return (
            <polyline
              key={`shadow-${s}`}
              points={`${p.x},${p.y + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2}`}
              fill="none"
              stroke="#000"
              strokeOpacity="0.4"
              strokeWidth={STRING_WIDTH[s]}
              pointerEvents="none"
            />
          );
        })}
        {OPEN.map((_, s) => {
          const p = pegPoint(s);
          return (
            <polyline
              key={s}
              points={`${p.x},${p.y} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)}`}
              fill="none"
              stroke={s >= 3 ? "#cfa766" : "#ece7da"}
              strokeWidth={STRING_WIDTH[s]}
              strokeLinejoin="round"
              pointerEvents="none"
            />
          );
        })}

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
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="7" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.75} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#1a0e08" strokeWidth="2.2">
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
