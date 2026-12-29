"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const ERHU_ASPECT = 1400 / 400;
export const ERHU_FOCUS = { x: 0.5, y: 0.5 };
export const ERHU_DEFAULT_ZOOM = 1.6;

const OPEN = [67, 60];
const POSITIONS = 12;
const CY = 200;
const NUT_X = 250;
const SCALE = 700;
const BRIDGE_X = NUT_X + SCALE;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(20, 26, (x - NUT_X) / SCALE);
const stringY = (i: number, x: number) => CY + (i - 0.5) * spread(x);
const halfWidth = (x: number) => lerp(24, 30, (x - NUT_X) / SCALE);
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 2 ? CY + halfWidth(x) : (stringY(0, x) + stringY(1, x)) / 2);

const STRING_WIDTH = [1.4, 1.9];
const STRING_COLOR = ["#e8e4d2", "#d6d0ba"];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function ErhuBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: POSITIONS + 1 }, (_, f) => {
      const xl = f === 0 ? 180 : posX(f - 1);
      const xr = f === 0 ? NUT_X - 2 : posX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1400 400" className="size-full" role="group" aria-label="二胡琴桿，點格子拉出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <linearGradient id="eh-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a2c1c" />
            <stop offset="0.45" stopColor="#3a160d" />
            <stop offset="1" stopColor="#1a0805" />
          </linearGradient>
          <linearGradient id="eh-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a3622" />
            <stop offset="1" stopColor="#2a0f08" />
          </linearGradient>
          <radialGradient id="eh-skin" cx="0.4" cy="0.38" r="0.7">
            <stop offset="0" stopColor="#d8caa2" />
            <stop offset="0.6" stopColor="#a8935e" />
            <stop offset="1" stopColor="#6e5a30" />
          </radialGradient>
          <pattern id="eh-scale" width="14" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 6 L7 0 L14 6 L7 12 Z" fill="none" stroke="#3a2c12" strokeWidth="1" opacity="0.5" />
          </pattern>
        </defs>

        <ellipse cx="700" cy="350" rx="560" ry="10" fill="#000" opacity="0.2" />

        <rect x="120" y={CY - 20} width={BRIDGE_X + 120 - 120} height="40" fill="#000" opacity="0.25" transform="translate(0 7)" />
        <rect x="120" y={CY - 20} width="1040" height="40" rx="6" fill="url(#eh-neck)" stroke="#1a0805" strokeWidth="2" />
        <rect x="120" y={CY - 20} width="1040" height="6" rx="3" fill="#fff" opacity="0.1" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={NUT_X + 40 + i * 190} y={CY - 20} width="8" height="40" fill="#b8924a" opacity="0.55" />
        ))}

        <g>
          <path d="M70 160 C60 160 56 176 56 200 C56 224 60 240 70 240 L170 236 L170 164 Z" fill="url(#eh-wood)" stroke="#1a0805" strokeWidth="2.5" />
          <path d="M80 172 L160 172 M80 228 L160 228" stroke="#d6b068" strokeWidth="2" opacity="0.55" />
          <rect x="82" y={CY - 8} width="68" height="16" rx="8" fill="#0a0403" opacity="0.7" />
          <line x1="122" y1="164" x2="122" y2="116" stroke="#2a0f08" strokeWidth="9" strokeLinecap="round" />
          <circle cx="122" cy="106" r="11" fill="url(#eh-wood)" stroke="#120504" strokeWidth="1.5" />
          <circle cx="122" cy="106" r="4" fill="#d6b068" opacity="0.6" />
          <line x1="144" y1="236" x2="144" y2="286" stroke="#2a0f08" strokeWidth="9" strokeLinecap="round" />
          <circle cx="144" cy="296" r="11" fill="url(#eh-wood)" stroke="#120504" strokeWidth="1.5" />
          <circle cx="144" cy="296" r="4" fill="#d6b068" opacity="0.6" />
        </g>

        <polygon points="906,70 1064,70 1130,200 1064,330 906,330 840,200" fill="#000" opacity="0.28" transform="translate(6 10)" />
        <polygon points="906,70 1064,70 1130,200 1064,330 906,330 840,200" fill="url(#eh-wood)" stroke="#120504" strokeWidth="3" />
        <polygon points="906,70 1064,70 1130,200 1064,330 906,330 840,200" fill="none" stroke="#d6b068" strokeWidth="1.5" opacity="0.4" transform="translate(985 200) scale(0.95) translate(-985 -200)" />
        <ellipse cx="985" cy="200" rx="92" ry="112" fill="url(#eh-skin)" stroke="#2a1a08" strokeWidth="2.5" />
        <ellipse cx="985" cy="200" rx="92" ry="112" fill="url(#eh-scale)" opacity="0.7" />
        <ellipse cx="948" cy="150" rx="40" ry="22" fill="#fff" opacity="0.14" />
        <circle cx="985" cy="200" r="4" fill="#1a0a05" opacity="0.4" />

        <rect x={BRIDGE_X - 4} y="168" width="9" height="64" rx="2" fill="#000" opacity="0.3" transform="translate(2 3)" />
        <rect x={BRIDGE_X - 4} y="168" width="9" height="64" rx="2" fill="#ead3a0" stroke="#7a6130" strokeWidth="1" />

        <circle cx="205" cy={CY} r="9" fill="none" stroke="#f0dcae" strokeWidth="2.6" />
        <rect x={NUT_X - 6} y={CY - 24} width="6" height="48" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        {OPEN.map((_, s) => (
          <polyline key={`sh-${s}`} points={`122,${s === 0 ? 116 : 286} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2}`} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={STRING_WIDTH[s]} pointerEvents="none" />
        ))}
        {OPEN.map((_, s) => (
          <polyline key={s} points={`${s === 0 ? "122,116" : "144,286"} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)}`} fill="none" stroke={STRING_COLOR[s]} strokeWidth={STRING_WIDTH[s]} strokeLinejoin="round" pointerEvents="none" />
        ))}

        {Array.from({ length: POSITIONS }, (_, n) => {
          const x = posX(n + 1);
          return <line key={n} x1={x} y1={rowEdge(0, x)} x2={x} y2={rowEdge(2, x)} stroke="#f0dcae" strokeOpacity="0.12" strokeWidth="1" pointerEvents="none" />;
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
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="9" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="9" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.8} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.4">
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
