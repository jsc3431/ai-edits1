"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const BANJO_ASPECT = 1500 / 520;
export const BANJO_FOCUS = { x: 0.5, y: 0.5 };
export const BANJO_DEFAULT_ZOOM = 2;

const OPEN = [67, 62, 59, 55, 50];
const FRETS = 12;
const CY = 260;
const NUT_X = 330;
const SCALE = 880;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 1040;
const POT_X = 1240;
const POT_R = 205;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fretX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const t = (x: number) => (x - NUT_X) / SCALE;
const stringY = (i: number, x: number) => CY + (i - 2) * lerp(9, 13.5, t(x));
const halfWidth = (x: number) => lerp(24, 38, Math.min(1, (x - NUT_X) / (BOARD_END - NUT_X)));
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 5 ? CY + halfWidth(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);
const headTop = (x: number) => CY - 30 - (x < 150 ? 8 : 0);

const HEAD_PATH = `M${NUT_X} ${CY - 26} L230 ${CY - 34} C170 ${CY - 44} 90 ${CY - 40} 66 ${CY - 18} C44 ${CY + 6} 70 ${CY + 36} 112 ${CY + 40} C160 ${CY + 44} 230 ${CY + 34} ${NUT_X} ${CY + 26} Z`;

const STRING_WIDTH = [1, 1.3, 1.7, 2.2, 1.2];
const MARKERS = [3, 5, 7, 9];
const BRACKETS = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function BanjoBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: FRETS + 1 }, (_, f) => {
      const xl = f === 0 ? 256 : fretX(f - 1);
      const xr = f === 0 ? NUT_X - 3 : fretX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1500 520" className="size-full" role="group" aria-label="班卓琴指板，點格子彈出該弦該格的音，手指橫向滑過可連奏">
        <defs>
          <linearGradient id="bj-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c28552" />
            <stop offset="0.5" stopColor="#95582f" />
            <stop offset="1" stopColor="#5f331a" />
          </linearGradient>
          <linearGradient id="bj-board" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a2a18" />
            <stop offset="1" stopColor="#1f1008" />
          </linearGradient>
          <radialGradient id="bj-head" cx="0.4" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#fffdf4" />
            <stop offset="0.7" stopColor="#efe7cf" />
            <stop offset="1" stopColor="#c9bd9a" />
          </radialGradient>
          <linearGradient id="bj-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f4f2" />
            <stop offset="0.5" stopColor="#a5a8ad" />
            <stop offset="1" stopColor="#5b5e63" />
          </linearGradient>
          <linearGradient id="bj-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a4a22" />
            <stop offset="1" stopColor="#3d1c0b" />
          </linearGradient>
        </defs>

        <ellipse cx="760" cy="500" rx="640" ry="12" fill="#000" opacity="0.2" />

        {[10, 8, 6, 4, 2].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={`${NUT_X},${CY - 30} ${POT_X},${CY - 44} ${POT_X},${CY + 44} ${NUT_X},${CY + 30}`} fill={["#3d1c0b", "#552713", "#703419", "#8a4a22", "#a2602e"][i]} />
            <path d={HEAD_PATH} fill={["#2a1208", "#3d1c0b", "#552713", "#703419", "#8a4a22"][i]} />
          </g>
        ))}
        <polygon points={`${NUT_X},${CY - 30} ${POT_X},${CY - 44} ${POT_X},${CY + 44} ${NUT_X},${CY + 30}`} fill="#000" opacity="0.28" transform="translate(0 8)" />
        <polygon points={`${NUT_X},${CY - 30} ${POT_X},${CY - 44} ${POT_X},${CY + 44} ${NUT_X},${CY + 30}`} fill="url(#bj-neck)" />
        <path d={HEAD_PATH} fill="#000" opacity="0.28" transform="translate(0 8)" />
        <path d={HEAD_PATH} fill="url(#bj-board)" stroke="#120804" strokeWidth="2" />
        <path d={`M100 ${CY - 8} C160 ${CY - 14} 220 ${CY - 10} 280 ${CY - 6}`} stroke="#d8c07a" strokeWidth="2.4" fill="none" opacity="0.7" />

        {[24, 20, 16, 12, 8, 4].map((k, i) => (
          <circle key={k} cx={POT_X} cy={CY - k} r={POT_R + 12} fill={["#2a1208", "#3d1c0b", "#552713", "#703419", "#8a4a22", "#a2602e"][i]} stroke="#1d0a04" strokeWidth="2" pointerEvents="none" />
        ))}
        <circle cx={POT_X} cy={CY} r={POT_R + 14} fill="#000" opacity="0.28" transform="translate(4 12)" />
        <circle cx={POT_X} cy={CY} r={POT_R + 12} fill="url(#bj-rim)" stroke="#1d0a04" strokeWidth="3" />
        <circle cx={POT_X} cy={CY} r={POT_R + 3} fill="url(#bj-metal)" stroke="#44474c" strokeWidth="2" />
        {BRACKETS.map((a, i) => (
          <g key={i}>
            <line x1={POT_X + Math.cos(a) * (POT_R - 6)} y1={CY + Math.sin(a) * (POT_R - 6)} x2={POT_X + Math.cos(a) * (POT_R + 11)} y2={CY + Math.sin(a) * (POT_R + 11)} stroke="#2a2c30" strokeWidth="5" strokeLinecap="round" />
            <circle cx={POT_X + Math.cos(a) * (POT_R + 11)} cy={CY + Math.sin(a) * (POT_R + 11)} r="4" fill="url(#bj-metal)" stroke="#2a2c30" strokeWidth="0.8" />
          </g>
        ))}
        <circle cx={POT_X} cy={CY} r={POT_R - 12} fill="url(#bj-head)" stroke="#a89c78" strokeWidth="2" />
        <circle cx={POT_X} cy={CY} r={POT_R - 40} fill="none" stroke="#d8cfb4" strokeWidth="1.5" opacity="0.7" />
        <ellipse cx={POT_X - 60} cy={CY - 70} rx="90" ry="40" fill="#fff" opacity="0.35" transform={`rotate(-25 ${POT_X - 60} ${CY - 70})`} />

        <rect x="1330" y={CY - 36} width="14" height="72" rx="5" fill="#000" opacity="0.3" transform="translate(3 4)" />
        <path d={`M1326 ${CY + 36} L1326 ${CY - 24} Q1337 ${CY - 42} 1348 ${CY - 24} L1348 ${CY + 36} Z`} fill="#f1dca8" stroke="#8a7140" strokeWidth="1" />
        <rect x="1350" y={CY - 30} width="60" height="60" rx="6" fill="url(#bj-metal)" stroke="#44474c" strokeWidth="1.5" />
        {OPEN.map((_, s) => (
          <circle key={s} cx="1392" cy={CY + (s - 2) * 11} r="2.6" fill="#2a2c30" />
        ))}

        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY + 38} ${NUT_X},${CY + 24}`} fill="#000" opacity="0.3" transform="translate(0 5)" />
        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY + 38} ${NUT_X},${CY + 24}`} fill="url(#bj-board)" />
        <polygon points={`${NUT_X},${CY - 24} ${BOARD_END},${CY - 38} ${BOARD_END},${CY - 32} ${NUT_X},${CY - 18}`} fill="#fff" opacity="0.07" />

        {OPEN.map((_, i) => {
          const x = 120 + i * 30;
          return (
            <g key={i}>
              <rect x={x - 7} y={CY - 34 - 12} width="14" height="12" rx="3" fill="url(#bj-metal)" stroke="#44474c" strokeWidth="0.8" />
              <circle cx={x} cy={CY - 6 + i * 3} r="9" fill="url(#bj-metal)" stroke="#44474c" strokeWidth="1.2" />
              <circle cx={x} cy={CY - 6 + i * 3} r="3" fill="#2a2c30" />
            </g>
          );
        })}

        {Array.from({ length: 19 }, (_, n) => {
          const x = fretX(n + 1);
          if (x > BOARD_END) return null;
          return (
            <g key={n}>
              <line x1={x} y1={rowEdge(0, x)} x2={x} y2={rowEdge(5, x)} stroke="#120804" strokeWidth="4" opacity="0.5" />
              <line x1={x} y1={rowEdge(0, x)} x2={x} y2={rowEdge(5, x)} stroke="#d9dee4" strokeWidth="2.4" />
            </g>
          );
        })}
        <rect x={NUT_X - 5} y={CY - 26} width="8" height="52" rx="2" fill="#f1ecd9" stroke="#a49c82" strokeWidth="1" />
        {MARKERS.map((n) => {
          const x = (fretX(n - 1) + fretX(n)) / 2;
          return <circle key={n} cx={x} cy={CY} r="5.5" fill="#f3efe2" opacity="0.92" />;
        })}
        {[-1, 1].map((d) => {
          const x = (fretX(11) + fretX(12)) / 2;
          return <circle key={d} cx={x} cy={CY + d * 10} r="5" fill="#f3efe2" opacity="0.92" />;
        })}

        {OPEN.map((_, s) => (
          <polyline
            key={`shadow-${s}`}
            points={`${120 + s * 30},${CY - 6 + s * 3 + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2} 1350,${CY + (s - 2) * 11 + 2}`}
            fill="none"
            stroke="#000"
            strokeOpacity="0.35"
            strokeWidth={STRING_WIDTH[s]}
            pointerEvents="none"
          />
        ))}
        {OPEN.map((_, s) => (
          <polyline
            key={s}
            points={`${120 + s * 30},${CY - 6 + s * 3} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)} 1350,${CY + (s - 2) * 11}`}
            fill="none"
            stroke={s === 3 || s === 2 ? "#b7a98a" : "#e9e6dc"}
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
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="6.5" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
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
