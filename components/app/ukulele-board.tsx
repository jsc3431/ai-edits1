"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const UKULELE_ASPECT = 1400 / 520;
export const UKULELE_FOCUS = { x: 0.37, y: 0.5 };
export const UKULELE_DEFAULT_ZOOM = 2.4;

const OPEN = [69, 64, 60, 67];
const POSITIONS = 12;
const CY = 260;
const NUT_X = 210;
const SCALE = 980;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 740;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(16, 24, Math.max(0, (x - NUT_X) / SCALE));
const stringY = (i: number, x: number) => CY + (i - 1.5) * spread(x);
const halfWidth = (x: number) => lerp(40, 56, Math.min(1, Math.max(0, (x - NUT_X) / (BOARD_END - NUT_X))));
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 4 ? CY + halfWidth(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);

// 照片比例：琴頭約 13%、指板約 32%、琴身約 55%，琴身寬約全長的 1/3
const BODY_PATH =
  "M640 205 C700 200 740 105 800 105 C860 105 900 150 940 150 C990 150 1040 30 1190 30 C1310 30 1380 130 1380 260 C1380 390 1310 490 1190 490 C1040 490 990 370 940 370 C900 370 860 415 800 415 C740 415 700 320 640 315 Z";
const HEAD_PATH =
  "M210 220 C170 218 120 205 86 200 C56 196 34 206 30 226 C28 242 30 250 30 260 C30 270 28 278 30 294 C34 314 56 324 86 320 C120 315 170 302 210 300 Z";

const PEG_X = [150, 90];
const headEdgeTop = (x: number) => 200 + (x - 86) * 0.145;
const pegPoint = (s: number) => {
  const x = s < 2 ? PEG_X[s] : PEG_X[3 - s];
  const y = headEdgeTop(x);
  return { x, y: s < 2 ? y : 520 - y, up: s < 2 };
};

const STRING_WIDTH = [1.3, 1.5, 1.7, 1.2];
const STRING_COLOR = ["#f2eee0", "#ece7d6", "#e6e1cf", "#dcd6c2"];
const DIAMONDS = [5, 7, 10];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function UkuleleBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: POSITIONS + 1 }, (_, f) => {
      const xl = f === 0 ? 110 : posX(f - 1);
      const xr = f === 0 ? NUT_X - 2 : posX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  const boardPoints = `${NUT_X},${CY - 40} ${BOARD_END},${CY - 56} ${BOARD_END},${CY + 56} ${NUT_X},${CY + 40}`;

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1400 520" className="size-full" role="group" aria-label="烏克麗麗指板，點格子彈出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="uk-top" cx="1130" cy="260" r="430" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#d9964a" />
            <stop offset="0.6" stopColor="#b87530" />
            <stop offset="1" stopColor="#6a3a14" />
          </radialGradient>
          <linearGradient id="uk-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#000" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="uk-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c98e4a" />
            <stop offset="1" stopColor="#7a4a1e" />
          </linearGradient>
          <linearGradient id="uk-ebony" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2420" />
            <stop offset="1" stopColor="#070504" />
          </linearGradient>
          <path id="uk-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="800" cy="508" rx="620" ry="10" fill="#000" opacity="0.2" />

        {[18, 15, 12, 9, 6, 3].map((k, i) => (
          <use key={k} href="#uk-body" fill={["#3a1c08", "#51290c", "#69360f", "#834516", "#9d561e", "#b66b2a"][i]} stroke="#2a1608" strokeWidth="2" transform={`translate(0 ${-k})`} pointerEvents="none" />
        ))}
        <use href="#uk-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#uk-body" fill="url(#uk-top)" stroke="#2a1608" strokeWidth="4" />
        <use href="#uk-body" fill="url(#uk-gloss)" />
        <use href="#uk-body" fill="none" stroke="#e6d9b0" strokeWidth="5" opacity="0.7" strokeLinejoin="round" />
        <use href="#uk-body" fill="none" stroke="#2a1608" strokeWidth="2" opacity="0.8" />

        <circle cx="880" cy={CY} r="70" fill="#120804" stroke="#2a1608" strokeWidth="3" />
        <circle cx="880" cy={CY} r="80" fill="none" stroke="#e6d9b0" strokeWidth="6" />
        <circle cx="880" cy={CY} r="86" fill="none" stroke="#2a1608" strokeWidth="2" />

        <rect x="1168" y="150" width="44" height="220" rx="10" fill="#000" opacity="0.3" transform="translate(3 5)" />
        <rect x="1168" y="150" width="44" height="220" rx="10" fill="#4a2a12" stroke="#1a0c04" strokeWidth="1.5" />
        <rect x="1186" y="160" width="8" height="200" rx="2" fill="#ead3a0" stroke="#8a7140" strokeWidth="1" />
        {OPEN.map((_, s) => (
          <circle key={s} cx={1203} cy={stringY(s, BRIDGE_X)} r="3" fill="#d8c07a" stroke="#6b5518" strokeWidth="0.8" />
        ))}

        {[8, 6, 4, 2].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={boardPoints} fill={["#4a2a12", "#63381a", "#7d4a22", "#9a5e2e"][i]} />
            <path d={HEAD_PATH} fill={["#4a2a12", "#63381a", "#7d4a22", "#9a5e2e"][i]} />
          </g>
        ))}
        <polygon points={boardPoints} fill="#000" opacity="0.25" transform="translate(0 6)" />
        <path d={HEAD_PATH} fill="#000" opacity="0.25" transform="translate(0 6)" />
        <path d={HEAD_PATH} fill="url(#uk-neck)" stroke="#2a1608" strokeWidth="2" />
        <polygon points={`${NUT_X},${CY - 46} 660,${CY - 62} 660,${CY + 62} ${NUT_X},${CY + 46}`} fill="url(#uk-neck)" />

        {[0, 1, 2, 3].map((s) => {
          const p = pegPoint(s);
          const dir = p.up ? -1 : 1;
          return (
            <g key={s}>
              <rect x={p.x - 3} y={p.up ? p.y - 12 : p.y + 2} width="6" height="10" rx="2" fill="#bfc6cc" />
              <circle cx={p.x} cy={p.y + dir * 20} r="13" fill="#efe6cf" stroke="#8a7a56" strokeWidth="1.4" />
              <circle cx={p.x} cy={p.y + dir * 20} r="5" fill="#8a7a56" opacity="0.5" />
              <circle cx={p.x} cy={p.y} r="5" fill="#bfc6cc" stroke="#5a636c" strokeWidth="0.8" />
            </g>
          );
        })}

        <polygon points={boardPoints} fill="url(#uk-ebony)" />
        <polygon points={`${NUT_X},${CY - 40} ${BOARD_END},${CY - 56} ${BOARD_END},${CY - 48} ${NUT_X},${CY - 32}`} fill="#fff" opacity="0.08" />
        <rect x={NUT_X - 4} y={CY - 41} width="6" height="82" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        {Array.from({ length: 14 }, (_, n) => {
          const x = posX(n + 1);
          return <line key={n} x1={x} y1={CY - halfWidth(x)} x2={x} y2={CY + halfWidth(x)} stroke="#e8e0cc" strokeOpacity="0.55" strokeWidth="2" pointerEvents="none" />;
        })}
        {DIAMONDS.map((n) => {
          const x = (posX(n - 1) + posX(n)) / 2;
          const r = Math.min(9, (posX(n) - posX(n - 1)) * 0.28);
          return <polygon key={n} points={`${x},${CY - r} ${x + r * 0.8},${CY} ${x},${CY + r} ${x - r * 0.8},${CY}`} fill="#f4efe0" opacity="0.85" pointerEvents="none" />;
        })}

        {OPEN.map((_, s) => {
          const p = pegPoint(s);
          return <polyline key={`sh-${s}`} points={`${p.x},${p.y + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2}`} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={STRING_WIDTH[s]} pointerEvents="none" />;
        })}
        {OPEN.map((_, s) => {
          const p = pegPoint(s);
          return <polyline key={s} points={`${p.x},${p.y} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)}`} fill="none" stroke={STRING_COLOR[s]} strokeWidth={STRING_WIDTH[s]} strokeLinejoin="round" pointerEvents="none" />;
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
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.8} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.2">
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
