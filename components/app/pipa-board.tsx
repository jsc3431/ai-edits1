"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const PIPA_ASPECT = 1400 / 440;
export const PIPA_FOCUS = { x: 0.45, y: 0.5 };
export const PIPA_DEFAULT_ZOOM = 1.8;

const OPEN = [69, 64, 62, 57];
const POSITIONS = 12;
const CY = 220;
const NUT_X = 250;
const SCALE = 900;
const BRIDGE_X = NUT_X + SCALE;
const BOARD_END = 760;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(13, 20, (x - NUT_X) / SCALE);
const stringY = (i: number, x: number) => CY + (i - 1.5) * spread(x);
const halfWidth = (x: number) => lerp(30, 44, Math.min(1, (x - NUT_X) / (BOARD_END - NUT_X)));
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth(x) : k === 4 ? CY + halfWidth(x) : (stringY(k - 1, x) + stringY(k, x)) / 2);

const BODY_PATH =
  "M640 222 L640 190 C640 160 700 134 780 118 C880 100 1000 78 1130 78 C1260 78 1330 138 1330 222 C1330 306 1260 366 1130 366 C1000 366 880 344 780 326 C700 310 640 284 640 254 Z";

const STRING_WIDTH = [0.9, 1.2, 1.6, 2.2];
const STRING_COLOR = ["#ece8dc", "#e4dfcf", "#d4cdb8", "#c2bba6"];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function PipaBoard({ targetMidi, onPress, onSound }: Props) {
  const { active, bind, keyboard } = usePadSurface((id, first) => {
    const [s, f] = id.split("-").map(Number);
    const midi = OPEN[s] + f;
    if (first) onPress(midi);
    else onSound(midi);
  });

  const pads = OPEN.flatMap((open, s) =>
    Array.from({ length: POSITIONS + 1 }, (_, f) => {
      const xl = f === 0 ? 170 : posX(f - 1);
      const xr = f === 0 ? NUT_X - 2 : posX(f);
      const points = `${xl},${rowEdge(s, xl)} ${xr},${rowEdge(s, xr)} ${xr},${rowEdge(s + 1, xr)} ${xl},${rowEdge(s + 1, xl)}`;
      const cx = (xl + xr) / 2;
      const cy = (rowEdge(s, cx) + rowEdge(s + 1, cx)) / 2;
      return { id: `${s}-${f}`, midi: open + f, points, cx, cy, s, f };
    }),
  );

  return (
    <div className="absolute inset-0 touch-none select-none" {...bind}>
      <svg viewBox="0 0 1400 440" className="size-full" role="group" aria-label="琵琶指板，點格子彈出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <linearGradient id="pp-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a4026" />
            <stop offset="0.5" stopColor="#5c2616" />
            <stop offset="1" stopColor="#2e120a" />
          </linearGradient>
          <linearGradient id="pp-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#000" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="pp-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a3a22" />
            <stop offset="1" stopColor="#3a180c" />
          </linearGradient>
          <path id="pp-body" d={BODY_PATH} />
        </defs>

        <ellipse cx="700" cy="410" rx="620" ry="12" fill="#000" opacity="0.2" />

        <use href="#pp-body" fill="#000" opacity="0.3" transform="translate(6 12)" />
        <use href="#pp-body" fill="url(#pp-top)" stroke="#1d0a04" strokeWidth="4" />
        <use href="#pp-body" fill="url(#pp-gloss)" />
        <use href="#pp-body" fill="none" stroke="#d9b36a" strokeWidth="2" opacity="0.7" transform="translate(985 222) scale(0.965 0.93) translate(-985 -222)" />

        <path d="M860 168 C830 200 830 244 860 276" stroke="#12060a" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d="M880 150 C844 196 844 248 880 294" stroke="#d9b36a" strokeWidth="1.5" fill="none" opacity="0.6" />

        <g>
          <polygon points="1070,196 1100,190 1100,254 1070,248" fill="#f0dcae" stroke="#8a7140" strokeWidth="1" />
          <rect x={BRIDGE_X - 8} y="176" width="14" height="88" rx="3" fill="#000" opacity="0.3" transform="translate(2 3)" />
          <rect x={BRIDGE_X - 8} y="176" width="14" height="88" rx="3" fill="#f0dcae" stroke="#8a7140" strokeWidth="1" />
        </g>

        <path d="M1200 190 L1296 190 L1296 254 L1200 254 Z" fill="#f0dcae" opacity="0.14" />
        {OPEN.map((_, s) => (
          <circle key={s} cx={1230} cy={CY + (s - 1.5) * 15} r="3" fill="#d8c07a" stroke="#6b5518" strokeWidth="0.8" />
        ))}

        <polygon points={`240,${CY - 34} ${BOARD_END + 20},${CY - 50} ${BOARD_END + 20},${CY + 50} 240,${CY + 34}`} fill="#000" opacity="0.28" transform="translate(0 6)" />
        <polygon points={`240,${CY - 34} ${BOARD_END + 20},${CY - 50} ${BOARD_END + 20},${CY + 50} 240,${CY + 34}`} fill="url(#pp-neck)" stroke="#1d0a04" strokeWidth="2" />

        <path d="M240 186 L130 186 C100 186 70 168 54 138 C46 122 54 108 70 112 C84 116 90 132 106 148 L240 148 Z" fill="url(#pp-neck)" stroke="#1d0a04" strokeWidth="2" transform="translate(0 30)" />
        <path d="M240 186 L130 186 C100 186 70 168 54 138 C46 122 54 108 70 112 C84 116 90 132 106 148 L240 148 Z" fill="none" stroke="#d9b36a" strokeWidth="1" opacity="0.5" transform="translate(0 30)" />
        <rect x="140" y={CY - 8} width="86" height="16" rx="8" fill="#0a0605" opacity="0.55" />
        {[0, 1, 2, 3].map((i) => {
          const x = 130 + i * 26;
          const up = i % 2 === 0;
          return (
            <g key={i}>
              <line x1={x} y1={up ? CY - 36 : CY + 36} x2={x} y2={up ? CY - 62 : CY + 62} stroke="#2a0f08" strokeWidth="6" strokeLinecap="round" />
              <ellipse cx={x} cy={up ? CY - 68 : CY + 68} rx="9" ry="7" fill="#e6c97a" stroke="#6b5518" strokeWidth="1" />
            </g>
          );
        })}

        <polygon points={`${NUT_X},${CY - 30} ${BOARD_END},${CY - 44} ${BOARD_END},${CY + 44} ${NUT_X},${CY + 30}`} fill="#000" opacity="0.3" transform="translate(0 4)" />
        <polygon points={`${NUT_X},${CY - 30} ${BOARD_END},${CY - 44} ${BOARD_END},${CY + 44} ${NUT_X},${CY + 30}`} fill="#241410" stroke="#0a0504" strokeWidth="1.5" />
        <rect x={NUT_X - 4} y={CY - 32} width="7" height="64" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        {Array.from({ length: POSITIONS }, (_, n) => {
          const x = posX(n + 1);
          return <rect key={n} x={x - 4} y={rowEdge(0, x) - 5} width="8" height={rowEdge(4, x) - rowEdge(0, x) + 10} rx="3" fill="#e2c88a" stroke="#6b5518" strokeWidth="0.8" opacity="0.85" pointerEvents="none" />;
        })}

        {OPEN.map((_, s) => (
          <polyline key={`sh-${s}`} points={`180,${CY + (s - 1.5) * 8 + 2} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2} 1260,${CY + (s - 1.5) * 15 + 2}`} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={STRING_WIDTH[s]} pointerEvents="none" />
        ))}
        {OPEN.map((_, s) => (
          <polyline key={s} points={`180,${CY + (s - 1.5) * 8} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)} 1260,${CY + (s - 1.5) * 15}`} fill="none" stroke={STRING_COLOR[s]} strokeWidth={STRING_WIDTH[s]} strokeLinejoin="round" pointerEvents="none" />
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
                aria-label={`第${p.s + 1}弦 第${p.f}個位置 ${label ?? ""}`}
                points={p.points}
                fill={lit ? "rgba(255,225,140,0.5)" : "transparent"}
                onKeyDown={keyboard(p.id)}
                onContextMenu={(e) => e.preventDefault()}
                className="outline-none focus-visible:stroke-[#ffd36a] focus-visible:stroke-2"
              />
              {targetMidi === p.midi && <circle cx={p.cx} cy={p.cy} r="8" fill="none" stroke="#ffd36a" strokeWidth="2.4" pointerEvents="none" />}
              {label && (
                <text x={p.cx} y={p.cy} textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600" fontFamily="ui-monospace, monospace" fill={lit ? "#fff0b8" : "#ffeccc"} fillOpacity={lit ? 1 : 0.8} pointerEvents="none" style={{ paintOrder: "stroke" }} stroke="#120a06" strokeWidth="2.4">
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
