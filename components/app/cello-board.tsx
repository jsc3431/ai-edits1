"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const CELLO_ASPECT = 1500 / 460;
export const CELLO_FOCUS = { x: 0.42, y: 0.5 };
export const CELLO_DEFAULT_ZOOM = 2;

// 畫面上的音高比真實大提琴高一個八度（A D G C 對應 57 50 43 36 再加 12），發聲時再降回來
export const CELLO_OPEN = [69, 62, 55, 48];
const POSITIONS = 12;
const CY = 230;
const NUT_X = 220;
const SCALE = 900;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 790;
const TAIL_X = 1320;
const BODY_SX = 1.1;
const BODY_SY = 1.25;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(12, 17, (x - NUT_X) / SCALE);
const stringY = (i: number, x: number) => CY + (i - 1.5) * spread(x);
const halfWidth = (x: number) => lerp(24, 38, Math.min(1, (x - NUT_X) / (BOARD_END - NUT_X)));
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 4 ? CY + halfWidth(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);

const BODY_PATH =
  "M790 230 L790 196 C790 150 850 120 900 126 C950 132 990 156 1020 166 C1050 176 1060 172 1090 160 C1130 142 1170 108 1240 108 C1310 108 1345 160 1345 230 C1345 300 1310 352 1240 352 C1170 352 1130 318 1090 300 C1060 288 1050 284 1020 294 C990 304 950 328 900 334 C850 340 790 310 790 264 Z";
const BODY_TRANSFORM = `translate(790 ${CY}) scale(${BODY_SX} ${BODY_SY}) translate(-790 -${CY})`;

const STRING_WIDTH = [1.2, 1.7, 2.4, 3.2];
const STRING_COLOR = ["#e6e2d4", "#d8d2bc", "#b9b4a2", "#9c9886"];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function CelloBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = CELLO_OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = CELLO_OPEN.flatMap((open, s) =>
    Array.from({ length: POSITIONS + 1 }, (_, f) => {
      const xl = f === 0 ? 150 : posX(f - 1);
      const xr = f === 0 ? NUT_X - 2 : posX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1500 460" className="size-full" role="group" aria-label="大提琴指板，點格子拉出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="ce-top" cx="1120" cy="230" r="360" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#c47a34" />
            <stop offset="0.5" stopColor="#8f4416" />
            <stop offset="0.85" stopColor="#552208" />
            <stop offset="1" stopColor="#1f0b04" />
          </radialGradient>
          <linearGradient id="ce-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id="ce-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a8622a" />
            <stop offset="1" stopColor="#5e2c10" />
          </linearGradient>
          <linearGradient id="ce-ebony" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2420" />
            <stop offset="0.5" stopColor="#14100d" />
            <stop offset="1" stopColor="#070504" />
          </linearGradient>
          <linearGradient id="ce-steel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f4f6f8" />
            <stop offset="1" stopColor="#7e8791" />
          </linearGradient>
          <path id="ce-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="800" cy="438" rx="660" ry="12" fill="#000" opacity="0.2" />

        <polygon points={`${NUT_X},${CY - 30} ${BOARD_END + 20},${CY - 44} ${BOARD_END + 20},${CY + 44} ${NUT_X},${CY + 30}`} fill="url(#ce-neck)" />

        <g transform={BODY_TRANSFORM}>
          <use href="#ce-body" fill="#000" opacity="0.3" transform="translate(5 9)" />
          <use href="#ce-body" fill="url(#ce-top)" stroke="#1d0a04" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <use href="#ce-body" fill="url(#ce-gloss)" />
          <use href="#ce-body" fill="none" stroke="#12080a" strokeWidth="3" transform={`translate(1068 ${CY}) scale(0.965 0.9) translate(-1068 -${CY})`} vectorEffect="non-scaling-stroke" />
          <use href="#ce-body" fill="none" stroke="#e8c98a" strokeWidth="1" opacity="0.45" transform={`translate(1068 ${CY}) scale(0.955 0.88) translate(-1068 -${CY})`} vectorEffect="non-scaling-stroke" />
          <path d="M1080 178 C1062 200 1062 225 1082 250" stroke="#0b0504" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M1080 282 C1062 260 1062 235 1082 210" stroke="#0b0504" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="1083" cy="176" r="4.5" fill="#0b0504" />
          <circle cx="1083" cy="284" r="4.5" fill="#0b0504" />
        </g>

        <polygon points={`${TAIL_X - 22},${CY - 14} ${TAIL_X + 64},${CY - 30} ${TAIL_X + 64},${CY + 30} ${TAIL_X - 22},${CY + 14}`} fill="url(#ce-ebony)" stroke="#000" strokeWidth="1.5" />
        {CELLO_OPEN.map((_, s) => (
          <circle key={s} cx={TAIL_X + 48} cy={CY + (s - 1.5) * 12} r="3.4" fill="#d8c07a" stroke="#6b5518" strokeWidth="0.8" />
        ))}
        <rect x="1398" y={CY - 5} width="60" height="10" rx="5" fill="url(#ce-steel)" stroke="#4a525a" strokeWidth="1" />
        <circle cx="1460" cy={CY} r="5" fill="#2a2420" />

        <path d={`M${NUT_X} ${CY - 30} L130 ${CY - 32} L130 ${CY + 32} L${NUT_X} ${CY + 30} Z`} fill="url(#ce-neck)" stroke="#2a1006" strokeWidth="2" />
        <rect x="150" y={CY - 8} width="62" height="16" rx="6" fill="#0a0605" opacity="0.55" />
        <g stroke="#2a1006" strokeWidth="2.2" fill="url(#ce-neck)">
          <circle cx="92" cy="216" r="50" />
          <circle cx="92" cy="216" r="35" fill="none" />
          <circle cx="92" cy="216" r="21" fill="none" />
          <circle cx="92" cy="216" r="9" fill="#4a200a" />
        </g>
        <path d="M130 252 C124 274 108 284 92 274" stroke="#2a1006" strokeWidth="2.2" fill="none" />
        {[0, 1, 2, 3].map((i) => {
          const x = 150 + i * 16;
          const up = i % 2 === 0;
          return (
            <g key={i}>
              <line x1={x} y1={up ? CY - 32 : CY + 32} x2={x} y2={up ? CY - 54 : CY + 54} stroke="#14100d" strokeWidth="7" strokeLinecap="round" />
              <ellipse cx={x} cy={up ? CY - 60 : CY + 60} rx="10" ry="8" fill="url(#ce-ebony)" stroke="#000" strokeWidth="1" />
            </g>
          );
        })}

        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY + 38} ${NUT_X},${CY + 24}`} fill="#000" opacity="0.3" transform="translate(0 5)" />
        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY + 38} ${NUT_X},${CY + 24}`} fill="url(#ce-ebony)" />
        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY - 32} ${NUT_X},${CY - 19}`} fill="#fff" opacity="0.08" />
        <rect x={NUT_X - 4} y={CY - 26} width="6" height="52" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        <rect x={BRIDGE_X - 4} y="186" width="10" height="88" rx="3" fill="#000" opacity="0.3" transform="translate(2 3)" />
        <path d={`M${BRIDGE_X - 4} 268 L${BRIDGE_X - 4} 208 Q${BRIDGE_X + 1} 184 ${BRIDGE_X + 6} 208 L${BRIDGE_X + 6} 268 Z`} fill="#ead3a0" stroke="#8a7140" strokeWidth="1" />
        <circle cx={BRIDGE_X + 1} cy="238" r="6" fill="#2a1006" opacity="0.25" />

        {CELLO_OPEN.map((_, s) => (
          <polyline
            key={`shadow-${s}`}
            points={`165,${CY + (s - 1.5) * 6 + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2} ${TAIL_X + 48},${CY + (s - 1.5) * 12 + 2}`}
            fill="none"
            stroke="#000"
            strokeOpacity="0.4"
            strokeWidth={STRING_WIDTH[s]}
            pointerEvents="none"
          />
        ))}
        {CELLO_OPEN.map((_, s) => (
          <polyline
            key={s}
            points={`165,${CY + (s - 1.5) * 6} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)} ${TAIL_X + 48},${CY + (s - 1.5) * 12}`}
            fill="none"
            stroke={STRING_COLOR[s]}
            strokeWidth={STRING_WIDTH[s]}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        ))}

        {Array.from({ length: POSITIONS }, (_, n) => {
          const x = posX(n + 1);
          return <line key={n} x1={x} y1={rowEdge(0, x)} x2={x} y2={rowEdge(4, x)} stroke="#e8e0cc" strokeOpacity="0.1" strokeWidth="1" pointerEvents="none" />;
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
                aria-label={`第${p.s + 1}弦 第${p.f}個位置 ${label ?? ""}`}
                points={p.points}
                fill={lit ? "rgba(255,225,140,0.5)" : "transparent"}
                onKeyDown={keyboard(p.id)}
                onContextMenu={(e) => e.preventDefault()}
                className="outline-none focus-visible:stroke-[#ffd36a] focus-visible:stroke-2"
              />
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="8" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.75} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.2">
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
