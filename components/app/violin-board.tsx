"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const VIOLIN_ASPECT = 1400 / 460;
export const VIOLIN_FOCUS = { x: 0.42, y: 0.5 };
export const VIOLIN_DEFAULT_ZOOM = 2;

const OPEN = [76, 69, 62, 55];
const POSITIONS = 12;
const CY = 230;
const NUT_X = 220;
const SCALE = 870;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 790;
const TAIL_X = 1190;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(11, 15.5, (x - NUT_X) / SCALE);
const stringY = (i: number, x: number) => CY + (i - 1.5) * spread(x);
const halfWidth = (x: number) => lerp(22, 34, Math.min(1, (x - NUT_X) / (BOARD_END - NUT_X)));
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 4 ? CY + halfWidth(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);

const BODY_PATH =
  "M790 230 L790 196 C790 150 850 120 900 126 C950 132 990 156 1020 166 C1050 176 1060 172 1090 160 C1130 142 1170 108 1240 108 C1310 108 1345 160 1345 230 C1345 300 1310 352 1240 352 C1170 352 1130 318 1090 300 C1060 288 1050 284 1020 294 C990 304 950 328 900 334 C850 340 790 310 790 264 Z";

const STRING_WIDTH = [0.9, 1.2, 1.6, 2.2];
const STRING_COLOR = ["#e6e2d4", "#dcd6c2", "#c9c3b0", "#b9b4a2"];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function ViolinBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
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
      <svg viewBox="0 0 1400 460" className="size-full" role="group" aria-label="小提琴指板，點格子拉出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="vl-top" cx="1100" cy="230" r="330" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e19a46" />
            <stop offset="0.5" stopColor="#b9631f" />
            <stop offset="0.85" stopColor="#7a3412" />
            <stop offset="1" stopColor="#2d1006" />
          </radialGradient>
          <linearGradient id="vl-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.04" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="vl-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c07a38" />
            <stop offset="1" stopColor="#7a3d16" />
          </linearGradient>
          <linearGradient id="vl-ebony" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2420" />
            <stop offset="0.5" stopColor="#14100d" />
            <stop offset="1" stopColor="#070504" />
          </linearGradient>
          <path id="vl-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="760" cy="430" rx="620" ry="12" fill="#000" opacity="0.2" />

        <polygon points={`60,${CY - 26} ${NUT_X},${CY - 28} ${BOARD_END + 20},${CY - 40} ${BOARD_END + 20},${CY + 40} ${NUT_X},${CY + 28} 60,${CY + 26}`} fill="#000" opacity="0.25" transform="translate(0 6)" />
        <polygon points={`${NUT_X},${CY - 28} ${BOARD_END + 20},${CY - 40} ${BOARD_END + 20},${CY + 40} ${NUT_X},${CY + 28}`} fill="url(#vl-neck)" />

        <use href="#vl-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#vl-body" fill="url(#vl-top)" stroke="#1d0a04" strokeWidth="4" />
        <use href="#vl-body" fill="url(#vl-gloss)" />
        <use href="#vl-body" fill="none" stroke="#12080a" strokeWidth="3" transform={`translate(1068 ${CY}) scale(0.965 0.9) translate(-1068 -${CY})`} />
        <use href="#vl-body" fill="none" stroke="#e8c98a" strokeWidth="1" opacity="0.5" transform={`translate(1068 ${CY}) scale(0.955 0.88) translate(-1068 -${CY})`} />

        <path d="M1080 178 C1062 200 1062 225 1082 250" stroke="#0b0504" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M1080 282 C1062 260 1062 235 1082 210" stroke="#0b0504" strokeWidth="7" strokeLinecap="round" fill="none" />
        <circle cx="1083" cy="176" r="5" fill="#0b0504" />
        <circle cx="1083" cy="284" r="5" fill="#0b0504" />

        <ellipse cx="1236" cy="312" rx="56" ry="28" fill="#000" opacity="0.3" transform="translate(3 5)" />
        <ellipse cx="1236" cy="312" rx="56" ry="28" fill="url(#vl-ebony)" stroke="#000" strokeWidth="1.5" />
        <ellipse cx="1226" cy="304" rx="30" ry="9" fill="#fff" opacity="0.1" />

        <polygon points={`${TAIL_X - 20},${CY - 12} 1290,${CY - 26} 1290,${CY + 26} ${TAIL_X - 20},${CY + 12}`} fill="url(#vl-ebony)" stroke="#000" strokeWidth="1.5" />
        {OPEN.map((_, s) => (
          <circle key={s} cx={1266} cy={CY + (s - 1.5) * 11} r="3.2" fill="#d8c07a" stroke="#6b5518" strokeWidth="0.8" />
        ))}
        <circle cx="1300" cy={CY} r="5" fill="#d8c07a" stroke="#6b5518" strokeWidth="1" />

        <path d={`M${NUT_X} ${CY - 28} L130 ${CY - 30} L130 ${CY + 30} L${NUT_X} ${CY + 28} Z`} fill="url(#vl-neck)" stroke="#2a1006" strokeWidth="2" />
        <rect x="150" y={CY - 7} width="62" height="14" rx="6" fill="#0a0605" opacity="0.55" />
        <g stroke="#2a1006" strokeWidth="2.2" fill="url(#vl-neck)">
          <circle cx="92" cy="218" r="46" />
          <circle cx="92" cy="218" r="32" fill="none" />
          <circle cx="92" cy="218" r="19" fill="none" />
          <circle cx="92" cy="218" r="8" fill="#5a2a0c" />
        </g>
        <path d="M130 250 C124 270 108 280 92 270" stroke="#2a1006" strokeWidth="2.2" fill="none" />
        {[0, 1, 2, 3].map((i) => {
          const x = 150 + i * 16;
          const up = i % 2 === 0;
          return (
            <g key={i}>
              <line x1={x} y1={up ? CY - 30 : CY + 30} x2={x} y2={up ? CY - 50 : CY + 50} stroke="#14100d" strokeWidth="6" strokeLinecap="round" />
              <ellipse cx={x} cy={up ? CY - 56 : CY + 56} rx="9" ry="7" fill="url(#vl-ebony)" stroke="#000" strokeWidth="1" />
            </g>
          );
        })}

        <polygon points={`${NUT_X},${CY - 22} ${BOARD_END},${CY - 34} ${BOARD_END},${CY + 34} ${NUT_X},${CY + 22}`} fill="#000" opacity="0.3" transform="translate(0 5)" />
        <polygon points={`${NUT_X},${CY - 22} ${BOARD_END},${CY - 34} ${BOARD_END},${CY + 34} ${NUT_X},${CY + 22}`} fill="url(#vl-ebony)" />
        <polygon points={`${NUT_X},${CY - 22} ${BOARD_END},${CY - 34} ${BOARD_END},${CY - 28} ${NUT_X},${CY - 17}`} fill="#fff" opacity="0.08" />
        <rect x={NUT_X - 4} y={CY - 24} width="6" height="48" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        <rect x="1086" y="194" width="9" height="72" rx="3" fill="#000" opacity="0.3" transform="translate(2 3)" />
        <path d="M1086 262 L1086 212 Q1090 194 1095 212 L1095 262 Z" fill="#ead3a0" stroke="#8a7140" strokeWidth="1" />
        <circle cx="1090" cy="238" r="5" fill="#2a1006" opacity="0.25" />

        {OPEN.map((_, s) => (
          <polyline
            key={`shadow-${s}`}
            points={`165,${CY + (s - 1.5) * 6 + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2} ${TAIL_X},${CY + (s - 1.5) * 11 + 2}`}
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
            points={`165,${CY + (s - 1.5) * 6} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)} ${TAIL_X},${CY + (s - 1.5) * 11}`}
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
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="7" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.75} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.2">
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
