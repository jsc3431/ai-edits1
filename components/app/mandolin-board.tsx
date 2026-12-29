"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const MANDOLIN_ASPECT = 1600 / 560;
export const MANDOLIN_FOCUS = { x: 0.4, y: 0.5 };
export const MANDOLIN_DEFAULT_ZOOM = 2.8;

const OPEN = [76, 69, 62, 55];
const FRETS = 12;
const CY = 280;
const NUT_X = 420;
const SCALE = 889;
const BRIDGE_X = NUT_X + SCALE;
const TAIL_X = 1505;
const BOARD_END = 1000;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fretX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(20, 30, Math.max(0, (x - NUT_X) / SCALE));
const halfWidth = (x: number) => lerp(49, 60, Math.min(1, Math.max(0, (x - NUT_X) / (BOARD_END - NUT_X))));
const courseY = (c: number, x: number) => CY + (c - 1.5) * spread(x);
const rowEdge = (k: number, x: number) => CY + (k - 2) * spread(x);

// 每一組弦是兩條靠在一起的雙弦，共八條，琴頭兩側各四個珍珠鈕
const STRINGS = OPEN.flatMap((_, c) => [-1, 1].map((d) => ({ c, d })));
const PEGS = [
  { x: 330, y: 206 },
  { x: 290, y: 190 },
  { x: 250, y: 170 },
  { x: 205, y: 177 },
];
const pegPoint = (i: number) => (i < 4 ? { ...PEGS[i], up: true } : { x: PEGS[7 - i].x, y: 560 - PEGS[7 - i].y, up: false });

// 照片比例：琴頭加琴頸約 48%，琴身約 52%，琴身寬約為長度的 0.65
const BODY_PATH =
  "M790 228 C900 214 1010 130 1130 66 C1220 26 1340 20 1430 46 C1530 76 1586 170 1586 280 C1586 390 1530 484 1430 514 C1340 540 1220 534 1130 494 C1010 430 900 346 790 332 Z";
const HEAD_PATH =
  "M420 226 L350 212 C310 200 300 170 262 168 C220 166 200 190 160 180 C110 170 70 160 36 190 C18 208 22 250 30 280 C22 310 18 352 36 370 C70 400 110 390 160 380 C200 370 220 394 262 392 C300 390 310 360 350 348 L420 334 Z";

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function MandolinBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: FRETS + 1 }, (_, f) => {
      const xl = f === 0 ? 250 : fretX(f - 1);
      const xr = f === 0 ? NUT_X - 3 : fretX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  const boardPoints = `${NUT_X},${CY - 49} ${BOARD_END},${CY - 60} ${BOARD_END},${CY + 60} ${NUT_X},${CY + 49}`;
  const stringPoints = (c: number, d: number, i: number, shadow: number) => {
    const p = pegPoint(i);
    const off = (x: number) => d * lerp(3, 3.4, Math.max(0, (x - NUT_X) / SCALE));
    return `${p.x},${p.y + shadow} ${NUT_X},${courseY(c, NUT_X) + off(NUT_X) + shadow} ${BRIDGE_X},${courseY(c, BRIDGE_X) + off(BRIDGE_X) + shadow} ${TAIL_X},${CY + (c - 1.5) * 10 + d * 3 + shadow}`;
  };

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1600 560" className="size-full" role="group" aria-label="曼陀林指板，點格子彈出該弦該格的音，手指橫向滑過可連奏">
        <defs>
          <radialGradient id="md-top" cx="1180" cy="280" r="460" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e8bb76" />
            <stop offset="0.6" stopColor="#cb9248" />
            <stop offset="1" stopColor="#7a4a1a" />
          </radialGradient>
          <linearGradient id="md-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#000" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="md-ebony" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2622" />
            <stop offset="1" stopColor="#0a0807" />
          </linearGradient>
          <linearGradient id="md-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6e4a5" />
            <stop offset="0.5" stopColor="#c9a24a" />
            <stop offset="1" stopColor="#8a6a22" />
          </linearGradient>
          <radialGradient id="md-pearl" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#cfd6d8" />
          </radialGradient>
          <path id="md-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="1190" cy="548" rx="470" ry="10" fill="#000" opacity="0.2" />

        {[18, 15, 12, 9, 6, 3].map((k, i) => (
          <use key={k} href="#md-body" fill={["#3a2410", "#4e3016", "#653f1c", "#7f5224", "#9a672e", "#b38038"][i]} stroke="#2a1608" strokeWidth="2" transform={`translate(0 ${-k})`} pointerEvents="none" />
        ))}
        <use href="#md-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#md-body" fill="url(#md-top)" stroke="#14100c" strokeWidth="10" />
        <use href="#md-body" fill="none" stroke="#f4efe0" strokeWidth="4" strokeDasharray="7 7" />
        <use href="#md-body" fill="url(#md-gloss)" />

        <ellipse cx="1074" cy={CY} rx="66" ry="106" fill="#0c0603" />
        <ellipse cx="1074" cy={CY} rx="78" ry="118" fill="none" stroke="#14100c" strokeWidth="8" />
        <ellipse cx="1074" cy={CY} rx="78" ry="118" fill="none" stroke="#f4efe0" strokeWidth="2.4" strokeDasharray="5 6" />

        <path d="M1128 280 C1128 170 1170 112 1215 112 C1262 112 1302 170 1302 280 C1302 390 1262 448 1215 448 C1170 448 1128 390 1128 280 Z" fill="url(#md-ebony)" stroke="#d9d4c4" strokeWidth="2.5" />
        <path d="M1150 280 C1150 190 1180 140 1215 140 C1252 140 1282 190 1282 280 C1282 370 1252 420 1215 420 C1180 420 1150 370 1150 280 Z" fill="none" stroke="#e8e2d0" strokeWidth="1.8" strokeDasharray="3 5" />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const y = 168 + i * 45;
          return <circle key={i} cx={1215} cy={y} r="7" fill="none" stroke="#e8e2d0" strokeWidth="1.8" />;
        })}
        <path d="M1170 215 C1190 240 1190 320 1170 345 M1260 215 C1240 240 1240 320 1260 345" fill="none" stroke="#e8e2d0" strokeWidth="2" />

        <rect x={BRIDGE_X - 7} y={CY - 164} width="14" height="328" rx="7" fill="#000" opacity="0.28" transform="translate(3 5)" />
        <rect x={BRIDGE_X - 7} y={CY - 164} width="14" height="328" rx="7" fill="#f2ead2" stroke="#8a7a56" strokeWidth="1.2" />
        <rect x={BRIDGE_X - 2} y={CY - 80} width="4" height="160" rx="2" fill="#2a1a0e" />

        <g>
          <path d={`M${TAIL_X + 6} ${CY - 74} C${TAIL_X + 56} ${CY - 74} ${TAIL_X + 66} ${CY + 74} ${TAIL_X + 6} ${CY + 74} C${TAIL_X - 20} ${CY + 40} ${TAIL_X - 20} ${CY - 40} ${TAIL_X + 6} ${CY - 74} Z`} fill="url(#md-gold)" stroke="#6b5018" strokeWidth="1.5" />
          <path d={`M${TAIL_X + 8} ${CY - 50} C${TAIL_X - 4} ${CY - 20} ${TAIL_X - 4} ${CY + 20} ${TAIL_X + 8} ${CY + 50}`} fill="none" stroke="#6b5018" strokeWidth="3" />
          <path d={`M${TAIL_X + 26} ${CY - 50} C${TAIL_X + 38} ${CY - 20} ${TAIL_X + 38} ${CY + 20} ${TAIL_X + 26} ${CY + 50}`} fill="none" stroke="#6b5018" strokeWidth="3" />
        </g>

        {[8, 6, 4, 2].map((k, i) => (
          <g key={k} transform={`translate(0 ${-k})`} pointerEvents="none">
            <polygon points={`${NUT_X},${CY - 54} 800,${CY - 64} 800,${CY + 64} ${NUT_X},${CY + 54}`} fill={["#14100c", "#1c1612", "#241c16", "#2e241c"][i]} />
            <path d={HEAD_PATH} fill={["#0a0807", "#100d0b", "#17120f", "#1e1815"][i]} />
          </g>
        ))}
        <polygon points={`${NUT_X},${CY - 54} 800,${CY - 64} 800,${CY + 64} ${NUT_X},${CY + 54}`} fill="#14100c" />
        <path d={HEAD_PATH} fill="url(#md-ebony)" stroke="#f4efe0" strokeWidth="3" />
        <path d="M380 250 C330 232 300 262 262 250 C226 238 214 206 180 214 C150 222 150 250 120 250 M380 310 C330 328 300 298 262 310 C226 322 214 354 180 346 C150 338 150 310 120 310" fill="none" stroke="#d9d4c4" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="96" cy={CY} r="16" fill="none" stroke="#d9d4c4" strokeWidth="2.4" />
        <circle cx="96" cy={CY} r="5" fill="#d9d4c4" />
        <path d="M130 280 C150 262 175 262 200 280 C175 298 150 298 130 280 Z" fill="none" stroke="#d9d4c4" strokeWidth="2.2" />

        {STRINGS.map((_, i) => {
          const p = pegPoint(i);
          const dir = p.up ? -1 : 1;
          return (
            <g key={i}>
              <rect x={p.x - 4} y={p.up ? p.y - 12 : p.y + 2} width="8" height="10" rx="2" fill="#bfc6cc" />
              <ellipse cx={p.x} cy={p.y + dir * 24} rx="14" ry="19" fill="url(#md-pearl)" stroke="#8a9094" strokeWidth="1.4" />
              <ellipse cx={p.x} cy={p.y + dir * 24} rx="5" ry="7" fill="#9aa2a6" opacity="0.5" />
              <circle cx={p.x} cy={p.y} r="4.5" fill="#bfc6cc" stroke="#5a636c" strokeWidth="0.8" />
            </g>
          );
        })}

        <polygon points={boardPoints} fill="url(#md-ebony)" stroke="#f4efe0" strokeWidth="2" />
        {Array.from({ length: 17 }, (_, n) => {
          const x = (fretX(n) + fretX(n + 1)) / 2;
          const r = Math.min(10, (fretX(n + 1) - fretX(n)) * 0.3);
          return (
            <g key={`inlay-${n}`} pointerEvents="none">
              <polygon points={`${x},${CY - r * 1.5} ${x + r * 0.9},${CY} ${x},${CY + r * 1.5} ${x - r * 0.9},${CY}`} fill="#ece6d2" opacity="0.9" />
              <circle cx={x} cy={CY - halfWidth(x) * 0.62} r={r * 0.35} fill="#ece6d2" opacity="0.7" />
              <circle cx={x} cy={CY + halfWidth(x) * 0.62} r={r * 0.35} fill="#ece6d2" opacity="0.7" />
            </g>
          );
        })}
        {Array.from({ length: 18 }, (_, n) => {
          const x = fretX(n + 1);
          return <line key={n} x1={x} y1={CY - halfWidth(x)} x2={x} y2={CY + halfWidth(x)} stroke="#d9dee4" strokeWidth="2.4" pointerEvents="none" />;
        })}
        <rect x={NUT_X - 5} y={CY - 50} width="8" height="100" rx="2" fill="#f1ecd9" stroke="#a49c82" strokeWidth="1" />

        {STRINGS.map(({ c, d }, i) => (
          <polyline key={`sh-${i}`} points={stringPoints(c, d, i, 2)} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={c < 2 ? 0.9 : 1.3} pointerEvents="none" />
        ))}
        {STRINGS.map(({ c, d }, i) => (
          <polyline key={i} points={stringPoints(c, d, i, 0)} fill="none" stroke={c < 2 ? "#ece7da" : "#cfa766"} strokeWidth={c < 2 ? 0.9 : 1.3} strokeLinejoin="round" pointerEvents="none" />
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
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="8" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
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
