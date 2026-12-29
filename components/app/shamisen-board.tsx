"use client";

import { degreeLabel, usePadSurface } from "./use-pad-surface";

export const SHAMISEN_ASPECT = 1400 / 400;
export const SHAMISEN_FOCUS = { x: 0.5, y: 0.5 };
export const SHAMISEN_DEFAULT_ZOOM = 1.7;

const OPEN = [67, 62, 55];
const POSITIONS = 12;
const CY = 200;
const NUT_X = 230;
const SCALE = 760;
const BRIDGE_X = NUT_X + SCALE;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const posX = (n: number) => NUT_X + SCALE * (1 - Math.pow(2, -n / 12));
const spread = (x: number) => lerp(14, 20, (x - NUT_X) / SCALE);
const stringY = (i: number, x: number) => CY + (i - 1) * spread(x);
const halfWidth = () => 24;
const rowEdge = (k: number, x: number) => (k === 0 ? CY - halfWidth() : k === 3 ? CY + halfWidth() : (stringY(k - 1, x) + stringY(k, x)) / 2);

const HEAD_D = "M60 176 C60 168 70 166 80 166 L190 170 L190 230 L80 234 C70 234 60 232 60 224 Z";
const SIDE_TONES = ["#1a0c07", "#2a140a", "#3a1c10", "#4c2616", "#5e301c"];
const DRUM_TONES = ["#1a0804", "#2a0e06", "#3e160a", "#56200e", "#6e2c14", "#86391a"];

const STRING_WIDTH = [1.0, 1.6, 2.4];
const STRING_COLOR = ["#f0ecdc", "#e2dcc6", "#d2cab0"];

interface Props {
  targetMidi?: number;
  onPress: (midi: number) => void;
  onSound: (midi: number) => void;
}

export function ShamisenBoard({ targetMidi, onPress, onSound }: Props) {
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
      <svg viewBox="0 0 1400 400" className="size-full" role="group" aria-label="三味線琴桿，點格子彈出該弦該位置的音，手指橫向滑過可連奏">
        <defs>
          <linearGradient id="sm-neck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a2a1c" />
            <stop offset="1" stopColor="#1a0c07" />
          </linearGradient>
          <linearGradient id="sm-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a3a22" />
            <stop offset="1" stopColor="#3a140a" />
          </linearGradient>
          <radialGradient id="sm-skin" cx="0.4" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#fbf6e6" />
            <stop offset="1" stopColor="#d9ccaa" />
          </radialGradient>
          <linearGradient id="sm-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a4a30" />
            <stop offset="0.35" stopColor="#4a2818" />
            <stop offset="1" stopColor="#1e0e08" />
          </linearGradient>
          <linearGradient id="sm-gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="sm-ivory" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="1" stopColor="#c9bc98" />
          </linearGradient>
          <linearGradient id="sm-peg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9a8a64" />
            <stop offset="0.45" stopColor="#fbf3dc" />
            <stop offset="1" stopColor="#8a7a54" />
          </linearGradient>
        </defs>

        <ellipse cx="700" cy="350" rx="580" ry="10" fill="#000" opacity="0.2" />

        <rect x="110" y={CY - 20} width="1080" height="40" rx="6" fill="#000" opacity="0.3" transform="translate(4 20)" />
        {[...SIDE_TONES].reverse().map((c, i) => (
          <rect key={`nk-${i}`} x="110" y={CY - 20} width="1080" height="40" rx="6" fill={c} stroke="#0e0604" strokeWidth="1" transform={`translate(0 ${(SIDE_TONES.length - i) * 2})`} pointerEvents="none" />
        ))}
        <rect x="110" y={CY - 20} width="1080" height="40" rx="6" fill="url(#sm-top)" stroke="#0e0604" strokeWidth="2" />
        <rect x="110" y={CY - 20} width="1080" height="40" rx="6" fill="url(#sm-gloss)" pointerEvents="none" />
        <rect x="116" y={CY - 17} width="1068" height="3" rx="1.5" fill="#fff" opacity="0.22" pointerEvents="none" />
        <rect x="116" y={CY + 15} width="1068" height="3" rx="1.5" fill="#000" opacity="0.35" pointerEvents="none" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={`gr-${i}`} d={`M${130 + i * 120} ${CY - 12} q60 ${i % 2 ? 4 : -4} 120 0`} fill="none" stroke="#1a0c07" strokeOpacity="0.35" strokeWidth="1" pointerEvents="none" />
        ))}

        {[...SIDE_TONES].reverse().map((c, i) => (
          <path key={`hd-${i}`} d={HEAD_D} fill={c} stroke="#0e0604" strokeWidth="1" transform={`translate(0 ${(SIDE_TONES.length - i) * 2.4})`} pointerEvents="none" />
        ))}
        <path d={HEAD_D} fill="url(#sm-top)" stroke="#0e0604" strokeWidth="2" />
        <path d={HEAD_D} fill="url(#sm-gloss)" pointerEvents="none" />
        <rect x="90" y={CY - 7} width="90" height="14" rx="7" fill="#050302" opacity="0.7" />
        {[0, 1, 2].map((i) => {
          const x = 100 + i * 36;
          const up = i !== 1;
          return (
            <g key={i}>
              <line x1={x + 3} y1={up ? CY - 34 : CY + 34} x2={x + 3} y2={up ? CY - 66 : CY + 66} stroke="#000" strokeOpacity="0.35" strokeWidth="10" strokeLinecap="round" />
              <line x1={x} y1={up ? CY - 34 : CY + 34} x2={x} y2={up ? CY - 66 : CY + 66} stroke="url(#sm-peg)" strokeWidth="10" strokeLinecap="round" />
              <ellipse cx={x + 2} cy={up ? CY - 69 : CY + 75} rx="11" ry="9" fill="#8a7a54" />
              <ellipse cx={x} cy={up ? CY - 72 : CY + 72} rx="11" ry="9" fill="url(#sm-ivory)" stroke="#8a7a56" strokeWidth="1.2" />
              <ellipse cx={x - 3} cy={up ? CY - 75 : CY + 69} rx="4" ry="2.4" fill="#fff" opacity="0.7" />
            </g>
          );
        })}
        <rect x={NUT_X - 8} y={CY - 26} width="8" height="52" rx="2" fill="#efe6cf" stroke="#9b9278" strokeWidth="0.8" />

        <rect x="860" y="94" width="330" height="212" rx="10" fill="#000" opacity="0.32" transform="translate(8 34)" />
        {[...DRUM_TONES].reverse().map((c, i) => (
          <rect key={`dr-${i}`} x="860" y="94" width="330" height="212" rx="10" fill={c} stroke="#0e0604" strokeWidth="1.5" transform={`translate(0 ${(DRUM_TONES.length - i) * 4})`} pointerEvents="none" />
        ))}
        <rect x="860" y="94" width="330" height="212" rx="10" fill="url(#sm-rim)" stroke="#0e0604" strokeWidth="3" />
        <rect x="860" y="94" width="330" height="212" rx="10" fill="url(#sm-gloss)" pointerEvents="none" />
        <rect x="872" y="104" width="306" height="192" rx="8" fill="#2a0e06" opacity="0.55" />
        <rect x="882" y="112" width="286" height="176" rx="6" fill="url(#sm-skin)" stroke="#6a5a38" strokeWidth="2" />
        <rect x="886" y="116" width="278" height="168" rx="5" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
        <ellipse cx="930" cy="148" rx="46" ry="16" fill="#fff" opacity="0.4" />
        <rect x="882" y="112" width="286" height="176" rx="6" fill="none" stroke="#2a1a0c" strokeWidth="1" opacity="0.3" />
        {Array.from({ length: 14 }, (_, i) => (
          <g key={`tk-${i}`} pointerEvents="none">
            <circle cx={872 + i * 23.5} cy="103" r="2.6" fill="#d8c07a" stroke="#4a3a14" strokeWidth="0.6" />
            <circle cx={872 + i * 23.5} cy="297" r="2.6" fill="#d8c07a" stroke="#4a3a14" strokeWidth="0.6" />
          </g>
        ))}

        <rect x={BRIDGE_X - 6} y="150" width="12" height="100" rx="3" fill="#000" opacity="0.3" transform="translate(2 3)" />
        <path d={`M${BRIDGE_X - 18} 244 L${BRIDGE_X - 18} 156 Q${BRIDGE_X} 148 ${BRIDGE_X + 18} 156 L${BRIDGE_X + 18} 244 Q${BRIDGE_X} 252 ${BRIDGE_X - 18} 244 Z`} fill="#3a2a14" stroke="#120a04" strokeWidth="1.2" />
        <path d={`M${BRIDGE_X - 18} 244 L${BRIDGE_X - 18} 156 Q${BRIDGE_X} 148 ${BRIDGE_X + 18} 156 L${BRIDGE_X + 18} 244 Q${BRIDGE_X} 252 ${BRIDGE_X - 18} 244 Z`} fill="url(#sm-gloss)" pointerEvents="none" />
        <rect x={BRIDGE_X - 18} y="150" width="36" height="7" rx="2" fill="url(#sm-ivory)" stroke="#8a7a56" strokeWidth="0.8" />
        <rect x={BRIDGE_X + 18} y="157" width="5" height="88" fill="#1a0c04" pointerEvents="none" />

        {OPEN.map((_, s) => (
          <polyline key={`sh-${s}`} points={`${s === 1 ? 100 : s === 0 ? 100 : 172},${s === 0 ? CY - 72 : s === 1 ? CY + 72 : CY - 72} ${NUT_X},${stringY(s, NUT_X) + 2} ${BRIDGE_X},${stringY(s, BRIDGE_X) + 2} 1160,${CY + (s - 1) * 22 + 2}`} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth={STRING_WIDTH[s]} pointerEvents="none" />
        ))}
        {OPEN.map((_, s) => (
          <polyline key={s} points={`${100 + s * 36},${s === 1 ? CY + 72 : CY - 72} ${NUT_X},${stringY(s, NUT_X)} ${BRIDGE_X},${stringY(s, BRIDGE_X)} 1160,${CY + (s - 1) * 22}`} fill="none" stroke={STRING_COLOR[s]} strokeWidth={STRING_WIDTH[s]} strokeLinejoin="round" pointerEvents="none" />
        ))}
        <rect x="1150" y={CY - 36} width="20" height="72" rx="4" fill="#3a2a14" opacity="0.6" pointerEvents="none" />

        {Array.from({ length: POSITIONS }, (_, n) => {
          const x = posX(n + 1);
          return <line key={n} x1={x} y1={rowEdge(0, x)} x2={x} y2={rowEdge(3, x)} stroke="#efe6cf" strokeOpacity="0.12" strokeWidth="1" pointerEvents="none" />;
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
