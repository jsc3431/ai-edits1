"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const OUD_ASPECT = 1600 / 760;
export const OUD_FOCUS = { x: 0.33, y: 0.5 };
export const OUD_DEFAULT_ZOOM = 2.2;

const OPEN = [67, 62, 57, 52, 47];
const POSITIONS = 12;
const CY = 380;
const NUT_X = 282;
const SCALE = 1141;
const BRIDGE_X = NUT_X + SCALE;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(13, 46, Math.max(0, (x - NUT_X) / SCALE));
const courseY = (c: number, x: number) => CY + (c - 2) * spread(x);
const rowEdge = (k: number, x: number) => CY + (k - 2.5) * spread(x);

// 五組弦，最高音那組是單弦，其餘四組是雙弦，共十一條
const STRINGS = OPEN.flatMap((_, c) => (c === 0 ? [{ c, d: 0 }] : [{ c, d: -1 }, { c, d: 1 }]));
const PEG_X = [260, 220, 180, 140, 100, 60];
const headEdgeTop = (x: number) => 336 + (x - 46) * 0.034;
const pegPoint = (i: number) => {
  const up = i < 6;
  const x = PEG_X[up ? i : STRINGS.length - 1 - i];
  const y = headEdgeTop(x);
  return { x, y: up ? y : 760 - y, up };
};

// 照片比例：琴頭約 17%、琴頸約 26%、琴身約 56%，琴身寬約為長度的 0.8
const BODY_PATH =
  "M694 340 C780 330 900 220 1040 130 C1160 52 1290 29 1400 30 C1510 31 1582 170 1582 380 C1582 590 1510 729 1400 730 C1290 731 1160 708 1040 630 C900 540 780 430 694 420 Z";
const HEAD_PATH = "M282 344 L46 336 Q20 334 20 360 L20 400 Q20 426 46 424 L282 416 Z";
const FINGERBOARD = `${NUT_X},${CY - 38} 740,${CY - 46} 804,${CY} 740,${CY + 46} ${NUT_X},${CY + 38}`;

function Rosette({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g pointerEvents="none">
      <circle cx={cx} cy={cy} r={r + 12} fill="#14100c" />
      <circle cx={cx} cy={cy} r={r + 7} fill="none" stroke="#efe4c4" strokeWidth="2" strokeDasharray="2 4" />
      <circle cx={cx} cy={cy} r={r} fill="#2a1a0e" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1={cx} y1={cy - r * 0.2} x2={cx} y2={cy - r * 0.95} stroke="#d9b36a" strokeWidth="1.4" transform={`rotate(${i * 22.5} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.7} fill="none" stroke="#efe4c4" strokeWidth="1.4" />
      <circle cx={cx} cy={cy} r={r * 0.45} fill="none" stroke="#d9b36a" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={r * 0.15} fill="#d9b36a" />
    </g>
  );
}

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function OudBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: POSITIONS + 1 }, (_, f) => {
      const xl = f === 0 ? 100 : posX(f - 1);
      const xr = f === 0 ? NUT_X - 2 : posX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  const stringPoints = (c: number, d: number, i: number, shadow: number) => {
    const p = pegPoint(i);
    const off = (x: number) => d * lerp(2.5, 5.5, Math.max(0, (x - NUT_X) / SCALE));
    return `${p.x},${p.y + shadow} ${NUT_X},${courseY(c, NUT_X) + off(NUT_X) + shadow} ${BRIDGE_X},${courseY(c, BRIDGE_X) + off(BRIDGE_X) + shadow}`;
  };

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1600 760" className="size-full" role="group" aria-label="烏德琴指板，點格子彈出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="od-top" cx="1100" cy="380" r="560" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e4b87c" />
            <stop offset="0.6" stopColor="#cb9556" />
            <stop offset="1" stopColor="#7e4d22" />
          </radialGradient>
          <linearGradient id="od-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.02" />
            <stop offset="1" stopColor="#000" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="od-ebony" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2e2620" />
            <stop offset="1" stopColor="#0a0706" />
          </linearGradient>
          <linearGradient id="od-pearl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d8e6dc" />
            <stop offset="0.5" stopColor="#96bcae" />
            <stop offset="1" stopColor="#e8dcc4" />
          </linearGradient>
          <path id="od-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="1140" cy="748" rx="520" ry="10" fill="#000" opacity="0.2" />

        {[24, 20, 16, 12, 8, 4].map((k, i) => (
          <use key={k} href="#od-body" fill={["#3a2410", "#4e3016", "#653f1c", "#7f5224", "#9a672e", "#b38038"][i]} stroke="#2a1608" strokeWidth="2" transform={`translate(0 ${-k})`} pointerEvents="none" />
        ))}
        <use href="#od-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#od-body" fill="url(#od-top)" stroke="#14100c" strokeWidth="10" />
        <use href="#od-body" fill="none" stroke="#f4efe0" strokeWidth="4" strokeDasharray="6 8" />
        <use href="#od-body" fill="url(#od-gloss)" />

        <Rosette cx={1037} cy={CY} r={91} />
        <Rosette cx={1199} cy={CY - 157} r={40} />
        <Rosette cx={1199} cy={CY + 157} r={40} />

        <ellipse cx="1283" cy={CY} rx="49" ry="140" fill="#14100c" />
        <ellipse cx="1283" cy={CY} rx="44" ry="134" fill="url(#od-pearl)" />
        <path d="M1283 262 C1262 290 1304 320 1283 380 C1262 440 1304 470 1283 498 M1252 300 C1240 340 1260 360 1252 400 M1314 300 C1326 340 1306 360 1314 400" fill="none" stroke="#1a110a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="1283" cy={CY} r="9" fill="#1a110a" />

        <rect x={BRIDGE_X - 18} y={CY - 130} width="36" height="260" rx="6" fill="#000" opacity="0.28" transform="translate(3 5)" />
        <rect x={BRIDGE_X - 18} y={CY - 130} width="36" height="260" rx="6" fill="url(#od-ebony)" stroke="#000" strokeWidth="1.5" />
        {STRINGS.map(({ c, d }, i) => (
          <circle key={i} cx={BRIDGE_X + 9} cy={courseY(c, BRIDGE_X) + d * 5.5} r="2.6" fill="#f2ead2" />
        ))}

        {[8, 6, 4, 2].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={FINGERBOARD} fill={["#14100c", "#1c1612", "#241c16", "#2e241c"][i]} />
            <path d={HEAD_PATH} fill={["#0a0706", "#100c0a", "#17120f", "#1e1815"][i]} />
          </g>
        ))}
        <path d={HEAD_PATH} fill="url(#od-ebony)" stroke="#d9d4c4" strokeWidth="2" />
        <path d="M60 380 L250 380" stroke="#d9b36a" strokeWidth="1.8" strokeDasharray="2 6" />

        {Array.from({ length: 12 }, (_, i) => {
          const up = i < 6;
          const x = PEG_X[up ? i : 11 - i];
          const y = headEdgeTop(x);
          const edge = up ? y : 760 - y;
          const dir = up ? -1 : 1;
          return (
            <g key={i} pointerEvents="none">
              <rect x={x - 4} y={up ? edge - 16 : edge} width="8" height="16" rx="2" fill="#241a14" />
              <ellipse cx={x} cy={edge + dir * 30} rx="11" ry="22" fill="url(#od-ebony)" stroke="#000" strokeWidth="1" />
              <ellipse cx={x - 3} cy={edge + dir * 30} rx="2.6" ry="14" fill="#fff" opacity="0.14" />
            </g>
          );
        })}

        <polygon points={FINGERBOARD} fill="url(#od-ebony)" stroke="#d9d4c4" strokeWidth="1.6" />
        {Array.from({ length: 11 }, (_, n) => {
          const x = NUT_X + 36 + n * 42;
          const half = lerp(38, 46, (x - NUT_X) / (740 - NUT_X));
          return (
            <g key={n} pointerEvents="none">
              <path d={`M${x} ${CY - half * 0.7} C${x + 14} ${CY - half * 0.3} ${x - 14} ${CY + half * 0.3} ${x} ${CY + half * 0.7}`} fill="none" stroke="#b8d2c6" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx={x + 18} cy={CY - half * 0.5} r="2.4" fill="#e8dcc4" />
              <circle cx={x + 18} cy={CY + half * 0.5} r="2.4" fill="#e8dcc4" />
            </g>
          );
        })}
        <rect x={NUT_X - 5} y={CY - 40} width="8" height="80" rx="2" fill="#f1ecd9" stroke="#a49c82" strokeWidth="1" />

        {STRINGS.map(({ c, d }, i) => (
          <polyline key={`ssh-${i}`} points={stringPoints(c, d, i, 2)} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={c < 2 ? 1 : 1.4} pointerEvents="none" />
        ))}
        {STRINGS.map(({ c, d }, i) => (
          <polyline key={`s-${i}`} points={stringPoints(c, d, i, 0)} fill="none" stroke={c < 3 ? "#efe9da" : "#d9c08a"} strokeWidth={c < 2 ? 1 : 1.4} strokeLinejoin="round" pointerEvents="none" />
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
                aria-label={`第${p.s + 1}組弦 第${p.f}格 ${label ?? ""}`}
                points={p.points}
                fill={lit ? "rgba(255,225,140,0.5)" : "transparent"}
                onKeyDown={keyboard(p.id)}
                onContextMenu={(e) => e.preventDefault()}
                className="outline-none focus-visible:stroke-[#ffd36a] focus-visible:stroke-2"
              />
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="9" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.85} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.4">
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
