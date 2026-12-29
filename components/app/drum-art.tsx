"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Stop = [number, string];

function Lin({ id, stops, vertical = false }: { id: string; stops: Stop[]; vertical?: boolean }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={vertical ? 0 : 1} y2={vertical ? 1 : 0}>
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
}

function Rad({ id, stops, cx = 0.4, cy = 0.35, r = 0.8 }: { id: string; stops: Stop[]; cx?: number; cy?: number; r?: number }) {
  return (
    <radialGradient id={id} cx={cx} cy={cy} r={r}>
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </radialGradient>
  );
}

const GOLD: Stop[] = [[0, "#fff3b0"], [0.45, "#d9a91e"], [1, "#8a5a00"]];
const BRONZE: Stop[] = [[0, "#f6d7a1"], [0.5, "#b9772d"], [1, "#5e3510"]];
const STEEL: Stop[] = [[0, "#f8fafc"], [0.5, "#aab4c3"], [1, "#5b6676"]];
const WOOD: Stop[] = [[0, "#f0c07a"], [0.5, "#b9803f"], [1, "#6b3f16"]];
const SKIN: Stop[] = [[0, "#ffe3c8"], [1, "#d99b6c"]];
const HEAD: [string, string] = ["#ffffff", "#ddd6c4"];

function Ground({ rx = 40 }: { rx?: number }) {
  return <ellipse cx="60" cy="95" rx={rx} ry="4" fill="#000" opacity="0.16" />;
}

interface CylProps {
  u: string;
  k: string;
  cx: number;
  top: number;
  rx: number;
  ry: number;
  h: number;
  shell: [string, string];
  head?: [string, string];
  rim: string;
  lugs?: number;
  wires?: boolean;
}

function Cyl({ u, k, cx, top, rx, ry, h, shell, head = HEAD, rim, lugs = 0, wires = false }: CylProps) {
  const bot = top + h;
  const sid = `${u}${k}s`;
  const hid = `${u}${k}h`;
  return (
    <g>
      <defs>
        <Lin id={sid} stops={[[0, shell[0]], [0.3, shell[1]], [0.7, shell[1]], [1, shell[0]]]} />
        <Rad id={hid} stops={[[0, head[0]], [1, head[1]]]} />
      </defs>
      <path d={`M${cx - rx} ${top} V${bot} A${rx} ${ry} 0 0 0 ${cx + rx} ${bot} V${top} Z`} fill={`url(#${sid})`} />
      {Array.from({ length: lugs }).map((_, i) => {
        const x = cx - rx + 9 + ((2 * rx - 18) / Math.max(lugs - 1, 1)) * i;
        return <rect key={i} x={x - 1.5} y={top + h * 0.25 + ry * 0.35} width="3" height={h * 0.45} rx="1.2" fill={rim} opacity="0.95" />;
      })}
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={rim} />
      <ellipse cx={cx} cy={top} rx={rx - 3} ry={Math.max(ry - 1.6, 2)} fill={`url(#${hid})`} />
      {wires &&
        [-0.5, -0.25, 0, 0.25, 0.5].map((d) => (
          <line key={d} x1={cx + d * rx * 1.5} y1={top - ry * 0.55} x2={cx + d * rx * 1.5} y2={top + ry * 0.55} stroke="#94a3b8" strokeWidth="0.7" opacity="0.55" />
        ))}
      <ellipse cx={cx - rx * 0.35} cy={top - ry * 0.25} rx={rx * 0.22} ry={ry * 0.18} fill="#fff" opacity="0.5" />
    </g>
  );
}

function Hoop({ cx, cy, rx, ry, count, color }: { cx: number; cy: number; rx: number; ry: number; count: number; color: string }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * 360;
        return <rect key={i} x={cx - 1.5} y={cy - ry} width="3" height="6" rx="1.2" fill={color} transform={`rotate(${a} ${cx} ${cy})`} />;
      })}
      <circle cx={cx} cy={cy} r={rx} fill="none" />
    </>
  );
}

const ART: Record<string, (u: string) => ReactNode> = {
  kick: (u) => (
    <g>
      <defs>
        <Rad id={`${u}kh`} stops={[[0, "#ffffff"], [1, "#d8d1bd"]]} cx={0.4} cy={0.35} r={0.85} />
        <Lin id={`${u}kr`} stops={STEEL} />
        <Lin id={`${u}ks`} stops={[[0, "#7f1d1d"], [0.5, "#b91c1c"], [1, "#4a0d0d"]]} />
      </defs>
      <ellipse cx="68" cy="52" rx="40" ry="42" fill={`url(#${u}ks)`} />
      <circle cx="56" cy="50" r="42" fill={`url(#${u}kr)`} />
      <Hoop cx={56} cy={50} rx={40} ry={41} count={10} color="#475569" />
      <circle cx="56" cy="50" r="36" fill="#7f1d1d" />
      <circle cx="56" cy="50" r="32" fill={`url(#${u}kh)`} />
      <circle cx="56" cy="52" r="10" fill="#cfc8b4" opacity="0.7" />
      <circle cx="46" cy="38" r="9" fill="#fff" opacity="0.35" />
      <Ground rx={46} />
    </g>
  ),
  snare: (u) => (
    <g>
      <Cyl u={u} k="sn" cx={60} top={46} rx={46} ry={14} h={26} shell={["#7b8794", "#e5e9ef"]} rim={"#9aa5b4"} lugs={7} wires />
      <Ground rx={46} />
    </g>
  ),
  tom: (u) => (
    <g>
      <Cyl u={u} k="tm" cx={60} top={34} rx={40} ry={13} h={42} shell={["#14306e", "#2f6fe0"]} rim="#aab4c3" lugs={4} />
      <Ground rx={42} />
    </g>
  ),
  tomlow: (u) => (
    <g>
      <Cyl u={u} k="tl" cx={60} top={26} rx={42} ry={13} h={58} shell={["#0f2557", "#1e55b8"]} rim="#aab4c3" lugs={5} />
      <Ground rx={44} />
    </g>
  ),
  drumdeep: (u) => (
    <g>
      <defs>
        <Lin id={`${u}db`} stops={[[0, "#5a0f0f"], [0.3, "#c62828"], [0.7, "#a31f1f"], [1, "#4a0a0a"]]} />
        <Rad id={`${u}dh`} stops={[[0, "#f3e6c8"], [1, "#c9b184"]]} />
        <Lin id={`${u}dg`} stops={GOLD} />
      </defs>
      <path d="M20 36 C8 52 8 72 20 86 A40 10 0 0 0 100 86 C112 72 112 52 100 36 Z" fill={`url(#${u}db)`} />
      <ellipse cx="60" cy="36" rx="41" ry="12" fill={`url(#${u}dg)`} />
      <ellipse cx="60" cy="36" rx="37" ry="10" fill={`url(#${u}dh)`} />
      {Array.from({ length: 11 }).map((_, i) => {
        const x = 22 + i * 7.6;
        const dx = (x - 60) / 41;
        const y = 36 + 12 * Math.sqrt(Math.max(0, 1 - dx * dx)) + 0.5;
        return <circle key={i} cx={x} cy={y} r="1.9" fill="#f6d46b" stroke="#8a5a00" strokeWidth="0.4" />;
      })}
      <circle cx="12" cy="60" r="3.4" fill="none" stroke="#f6d46b" strokeWidth="1.8" />
      <circle cx="108" cy="60" r="3.4" fill="none" stroke="#f6d46b" strokeWidth="1.8" />
      <Ground rx={44} />
    </g>
  ),
  conga: (u) => (
    <g>
      <defs>
        <Lin id={`${u}cb`} stops={[[0, "#6b2d0a"], [0.35, "#d77a2a"], [0.7, "#b8601c"], [1, "#552208"]]} />
        <Rad id={`${u}ch`} stops={[[0, "#f0e2c0"], [1, "#bfa77a"]]} />
        <Lin id={`${u}cr`} stops={STEEL} />
      </defs>
      <path d="M26 30 L94 30 L84 86 A24 7 0 0 1 36 86 Z" fill={`url(#${u}cb)`} />
      {[0.25, 0.5, 0.75].map((f) => (
        <path key={f} d={`M${26 + f * 68} 34 L${36 + f * 48} 88`} stroke="#3b1505" strokeWidth="0.8" opacity="0.4" fill="none" />
      ))}
      <ellipse cx="60" cy="30" rx="36" ry="11" fill={`url(#${u}cr)`} />
      <ellipse cx="60" cy="30" rx="32" ry="9" fill={`url(#${u}ch)`} />
      <ellipse cx="50" cy="27" rx="9" ry="2.6" fill="#fff" opacity="0.5" />
      <Ground rx={30} />
    </g>
  ),
  bongo: (u) => (
    <g>
      <defs>
        <Lin id={`${u}bg`} stops={WOOD} vertical />
      </defs>
      <rect x="40" y="56" width="40" height="8" rx="3" fill={`url(#${u}bg)`} />
      <Cyl u={u} k="b1" cx={38} top={36} rx={26} ry={9} h={46} shell={["#6b3f16", "#d9944a"]} head={["#f0e2c0", "#bfa77a"]} rim="#c4ccd6" lugs={3} />
      <Cyl u={u} k="b2" cx={84} top={42} rx={22} ry={8} h={40} shell={["#6b3f16", "#d9944a"]} head={["#f0e2c0", "#bfa77a"]} rim="#c4ccd6" lugs={3} />
      <Ground rx={48} />
    </g>
  ),
  tabla: (u) => (
    <g>
      <Cyl u={u} k="tb" cx={60} top={40} rx={36} ry={13} h={40} shell={["#4a2410", "#a0602c"]} head={["#e9d9b4", "#b69b66"]} rim="#3b1a0a" lugs={0} />
      <ellipse cx="60" cy="40" rx="12" ry="4.4" fill="#111827" />
      <ellipse cx="60" cy="40" rx="25" ry="8.6" fill="none" stroke="#3b1a0a" strokeWidth="1.2" opacity="0.7" />
      {[-24, -12, 0, 12, 24].map((d) => (
        <path key={d} d={`M${60 + d} 52 L${60 + d * 0.8} 78`} stroke="#2a1208" strokeWidth="1.6" opacity="0.55" />
      ))}
      <Ground rx={38} />
    </g>
  ),
  woodhi: (u) => (
    <g>
      <defs>
        <Lin id={`${u}bs`} stops={[[0, "#e9d6a3"], [1, "#9c8450"]]} />
      </defs>
      <Cyl u={u} k="bh" cx={60} top={56} rx={42} ry={13} h={16} shell={["#5a1a0e", "#b8402a"]} head={["#f3e8c8", "#c4b17f"]} rim="#7a3a1a" lugs={0} />
      <ellipse cx="60" cy="56" rx="7" ry="2.4" fill="#4b2a14" />
      {Array.from({ length: 12 }).map((_, i) => (
        <circle key={i} cx={22 + i * 7.1} cy={72 + Math.sin((i / 11) * Math.PI) * 3} r="1.4" fill="#f0c36a" />
      ))}
      <line x1="26" y1="12" x2="62" y2="48" stroke={`url(#${u}bs)`} strokeWidth="4.5" strokeLinecap="round" />
      <line x1="94" y1="12" x2="58" y2="48" stroke={`url(#${u}bs)`} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="26" cy="12" r="3" fill="#cdb67c" />
      <circle cx="94" cy="12" r="3" fill="#cdb67c" />
      <Ground rx={44} />
    </g>
  ),
  wood: (u) => (
    <g>
      <defs>
        <Rad id={`${u}wb`} stops={[[0, "#f6c987"], [0.6, "#c47f2f"], [1, "#6b3a0e"]]} cx={0.35} cy={0.3} r={0.85} />
        <Lin id={`${u}ws`} stops={WOOD} />
      </defs>
      <ellipse cx="54" cy="56" rx="38" ry="31" fill={`url(#${u}wb)`} />
      <path d="M22 54 Q54 70 86 54" stroke="#3b1c06" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M26 42 Q54 30 82 42" stroke="#fde1a8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" />
      <line x1="98" y1="14" x2="76" y2="40" stroke={`url(#${u}ws)`} strokeWidth="4" strokeLinecap="round" />
      <circle cx="99" cy="13" r="5.5" fill="#8a4b12" />
      <Ground rx={40} />
    </g>
  ),
  ban: (u) => (
    <g>
      <defs>
        <Lin id={`${u}bn`} stops={[[0, "#5b2e0e"], [0.4, "#c4863f"], [1, "#6a3a14"]]} />
      </defs>
      <g transform="rotate(-13 60 60)">
        <rect x="32" y="14" width="24" height="72" rx="3" fill={`url(#${u}bn)`} />
        <line x1="38" y1="22" x2="38" y2="80" stroke="#3b1c06" strokeWidth="0.7" opacity="0.35" />
        <line x1="46" y1="22" x2="46" y2="80" stroke="#3b1c06" strokeWidth="0.7" opacity="0.35" />
      </g>
      <g transform="rotate(13 60 60)">
        <rect x="64" y="14" width="24" height="72" rx="3" fill={`url(#${u}bn)`} />
        <line x1="70" y1="22" x2="70" y2="80" stroke="#3b1c06" strokeWidth="0.7" opacity="0.35" />
        <line x1="78" y1="22" x2="78" y2="80" stroke="#3b1c06" strokeWidth="0.7" opacity="0.35" />
      </g>
      <path d="M50 22 Q60 6 70 22" stroke="#b91c1c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Ground rx={38} />
    </g>
  ),
  click: (u) => (
    <g>
      <defs>
        <Lin id={`${u}mw`} stops={[[0, "#5b3410"], [0.4, "#c8883a"], [1, "#6b3f16"]]} />
        <Lin id={`${u}ms`} stops={STEEL} />
      </defs>
      <path d="M45 10 H75 L98 90 H22 Z" fill={`url(#${u}mw)`} />
      <path d="M52 26 H68 L78 80 H42 Z" fill="#3b1c06" opacity="0.35" />
      <line x1="60" y1="82" x2="72" y2="22" stroke={`url(#${u}ms)`} strokeWidth="2.6" strokeLinecap="round" />
      <rect x="64" y="34" width="12" height="9" rx="2" fill="#475569" transform="rotate(10 70 38)" />
      <circle cx="60" cy="84" r="3" fill="#475569" />
      <Ground rx={40} />
    </g>
  ),
  tick: (u) => (
    <g>
      <defs>
        <Lin id={`${u}tb`} stops={[[0, "#475569"], [1, "#111827"]]} vertical />
      </defs>
      <rect x="24" y="18" width="72" height="64" rx="11" fill={`url(#${u}tb)`} />
      <rect x="33" y="27" width="54" height="22" rx="4" fill="#3b2a0a" />
      <rect x="35" y="29" width="50" height="18" rx="3" fill="#f3b63a" opacity="0.88" />
      <rect x="43" y="33" width="6" height="10" fill="#7a5410" />
      <rect x="54" y="33" width="6" height="10" fill="#7a5410" />
      <circle cx="60" cy="66" r="7" fill="#f3b63a" />
      <circle cx="58" cy="64" r="2.4" fill="#fff" opacity="0.6" />
      <circle cx="38" cy="66" r="3.6" fill="#94a3b8" />
      <circle cx="82" cy="66" r="3.6" fill="#94a3b8" />
      <Ground rx={40} />
    </g>
  ),
  hat: (u) => (
    <g>
      <defs>
        <Lin id={`${u}hg`} stops={GOLD} />
        <Lin id={`${u}hd`} stops={BRONZE} />
        <Lin id={`${u}hs`} stops={STEEL} />
      </defs>
      <rect x="58" y="50" width="4" height="44" fill={`url(#${u}hs)`} />
      <ellipse cx="60" cy="95" rx="22" ry="3" fill="#000" opacity="0.18" />
      <ellipse cx="60" cy="44" rx="46" ry="9" fill={`url(#${u}hd)`} />
      <ellipse cx="60" cy="35" rx="46" ry="9" fill={`url(#${u}hg)`} />
      <ellipse cx="60" cy="35" rx="30" ry="5.4" fill="none" stroke="#8a5a00" strokeWidth="0.7" opacity="0.5" />
      <ellipse cx="60" cy="32" rx="9" ry="3.4" fill="#fff3b0" />
      <ellipse cx="46" cy="33" rx="12" ry="1.6" fill="#fff" opacity="0.55" />
    </g>
  ),
  cymbal: (u) => (
    <g>
      <defs>
        <Lin id={`${u}yg`} stops={GOLD} />
        <Lin id={`${u}ys`} stops={STEEL} />
      </defs>
      <rect x="58" y="50" width="4" height="44" fill={`url(#${u}ys)`} />
      <ellipse cx="60" cy="95" rx="22" ry="3" fill="#000" opacity="0.18" />
      <g transform="rotate(-9 60 42)">
        <ellipse cx="60" cy="42" rx="52" ry="14" fill={`url(#${u}yg)`} />
        <ellipse cx="60" cy="42" rx="40" ry="10" fill="none" stroke="#8a5a00" strokeWidth="0.7" opacity="0.5" />
        <ellipse cx="60" cy="42" rx="28" ry="7" fill="none" stroke="#8a5a00" strokeWidth="0.7" opacity="0.5" />
        <ellipse cx="60" cy="39" rx="11" ry="5" fill="#fff3b0" />
        <ellipse cx="42" cy="38" rx="14" ry="2" fill="#fff" opacity="0.5" />
      </g>
    </g>
  ),
  gong: (u) => (
    <g>
      <defs>
        <Rad id={`${u}gg`} stops={[[0, "#f3cf8a"], [0.6, "#a96a22"], [1, "#4f2a0a"]]} cx={0.4} cy={0.35} r={0.85} />
        <Rad id={`${u}gb`} stops={[[0, "#ffe9b5"], [1, "#b9772d"]]} />
        <Lin id={`${u}gw`} stops={WOOD} />
      </defs>
      <rect x="10" y="8" width="100" height="6" rx="2" fill={`url(#${u}gw)`} />
      <rect x="10" y="8" width="6" height="86" rx="2" fill={`url(#${u}gw)`} />
      <rect x="104" y="8" width="6" height="86" rx="2" fill={`url(#${u}gw)`} />
      <line x1="38" y1="14" x2="46" y2="26" stroke="#7a2e12" strokeWidth="1.6" />
      <line x1="82" y1="14" x2="74" y2="26" stroke="#7a2e12" strokeWidth="1.6" />
      <circle cx="60" cy="56" r="34" fill={`url(#${u}gg)`} />
      <circle cx="60" cy="56" r="25" fill="none" stroke="#3b1c06" strokeWidth="0.9" opacity="0.4" />
      <circle cx="60" cy="56" r="16" fill="none" stroke="#3b1c06" strokeWidth="0.9" opacity="0.4" />
      <circle cx="60" cy="56" r="10" fill={`url(#${u}gb)`} />
      <ellipse cx="46" cy="40" rx="10" ry="4" fill="#fff" opacity="0.28" transform="rotate(-35 46 40)" />
    </g>
  ),
  gonghi: (u) => (
    <g>
      <defs>
        <Rad id={`${u}hg`} stops={[[0, "#fde7b0"], [0.6, "#c68a35"], [1, "#6b3f12"]]} cx={0.4} cy={0.35} r={0.85} />
        <Rad id={`${u}hb`} stops={[[0, "#fff1c8"], [1, "#c68a35"]]} />
        <Lin id={`${u}hw`} stops={WOOD} />
      </defs>
      <rect x="22" y="10" width="76" height="5" rx="2" fill={`url(#${u}hw)`} />
      <rect x="22" y="10" width="5" height="80" rx="2" fill={`url(#${u}hw)`} />
      <rect x="93" y="10" width="5" height="80" rx="2" fill={`url(#${u}hw)`} />
      <line x1="46" y1="15" x2="52" y2="32" stroke="#7a2e12" strokeWidth="1.5" />
      <line x1="74" y1="15" x2="68" y2="32" stroke="#7a2e12" strokeWidth="1.5" />
      <circle cx="60" cy="56" r="24" fill={`url(#${u}hg)`} />
      <circle cx="60" cy="56" r="17" fill="none" stroke="#3b1c06" strokeWidth="0.8" opacity="0.4" />
      <circle cx="60" cy="56" r="8" fill={`url(#${u}hb)`} />
      <ellipse cx="50" cy="46" rx="7" ry="3" fill="#fff" opacity="0.3" transform="rotate(-35 50 46)" />
    </g>
  ),
  chime: (u) => (
    <g>
      <defs>
        <Lin id={`${u}cg`} stops={[[0, "#8a5a00"], [0.35, "#ffe08a"], [0.7, "#d9a91e"], [1, "#6b4300"]]} />
      </defs>
      <path d="M38 8 Q60 26 82 8" stroke="#b91c1c" strokeWidth="2" fill="none" strokeLinecap="round" />
      <line x1="38" y1="8" x2="38" y2="34" stroke="#b91c1c" strokeWidth="1.8" />
      <line x1="82" y1="8" x2="82" y2="34" stroke="#b91c1c" strokeWidth="1.8" />
      <path d="M22 70 Q22 36 38 36 Q54 36 54 70 Q38 76 22 70 Z" fill={`url(#${u}cg)`} />
      <path d="M66 70 Q66 36 82 36 Q98 36 98 70 Q82 76 66 70 Z" fill={`url(#${u}cg)`} />
      <ellipse cx="38" cy="71" rx="16" ry="4" fill="#5a3a00" opacity="0.6" />
      <ellipse cx="82" cy="71" rx="16" ry="4" fill="#5a3a00" opacity="0.6" />
      <circle cx="38" cy="75" r="3" fill="#3b2a0a" />
      <circle cx="82" cy="75" r="3" fill="#3b2a0a" />
      <Ground rx={36} />
    </g>
  ),
  triangle: (u) => (
    <g>
      <defs>
        <Lin id={`${u}tr`} stops={STEEL} />
      </defs>
      <line x1="60" y1="2" x2="60" y2="16" stroke="#b91c1c" strokeWidth="2" />
      <path d="M44 82 H100 L60 16 L24 78" stroke={`url(#${u}tr)`} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <path d="M44 82 H100 L60 16" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" fill="none" opacity="0.55" transform="translate(-1 -1)" />
      <line x1="104" y1="30" x2="76" y2="62" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
      <Ground rx={38} />
    </g>
  ),
  tambo: (u) => (
    <g>
      <defs>
        <Rad id={`${u}th`} stops={[[0, "#f6ecd2"], [1, "#cdb98a"]]} />
        <Lin id={`${u}tf`} stops={[[0, "#6b3f16"], [0.5, "#d4954a"], [1, "#6b3f16"]]} />
        <Lin id={`${u}tj`} stops={STEEL} />
      </defs>
      <circle cx="60" cy="50" r="40" fill={`url(#${u}tf)`} />
      <circle cx="60" cy="50" r="33" fill={`url(#${u}th)`} />
      {[0, 60, 120, 180, 240, 300].map((a) => {
        const r = (a * Math.PI) / 180;
        const x = 60 + Math.cos(r) * 40;
        const y = 50 + Math.sin(r) * 40;
        return (
          <g key={a}>
            <circle cx={x - 3} cy={y} r="4.6" fill={`url(#${u}tj)`} stroke="#475569" strokeWidth="0.6" />
            <circle cx={x + 3} cy={y} r="4.6" fill={`url(#${u}tj)`} stroke="#475569" strokeWidth="0.6" />
          </g>
        );
      })}
      <ellipse cx="46" cy="36" rx="12" ry="5" fill="#fff" opacity="0.5" transform="rotate(-35 46 36)" />
      <Ground rx={40} />
    </g>
  ),
  cowbell: (u) => (
    <g>
      <defs>
        <Lin id={`${u}cb`} stops={[[0, "#1f2937"], [0.3, "#6b7686"], [0.65, "#3b4452"], [1, "#111827"]]} />
      </defs>
      <path d="M32 28 H88 L100 78 H20 Z" fill={`url(#${u}cb)`} />
      <ellipse cx="60" cy="28" rx="28" ry="6" fill="#0f172a" />
      <ellipse cx="60" cy="27" rx="25" ry="4.6" fill="#1e293b" />
      <ellipse cx="60" cy="78" rx="40" ry="7" fill="#0b1220" />
      <rect x="38" y="46" width="44" height="3" fill="#0f172a" opacity="0.6" />
      <path d="M36 36 L30 70" stroke="#fff" strokeWidth="2" opacity="0.28" strokeLinecap="round" />
      <Ground rx={42} />
    </g>
  ),
  shaker: (u) => (
    <g>
      <defs>
        <Rad id={`${u}sb`} stops={[[0, "#fb7185"], [0.6, "#c81e3a"], [1, "#6d0f1f"]]} cx={0.35} cy={0.3} r={0.85} />
        <Lin id={`${u}sh`} stops={WOOD} />
      </defs>
      <rect x="55" y="58" width="10" height="32" rx="4" fill={`url(#${u}sh)`} />
      <circle cx="60" cy="92" r="4" fill="#6b3f16" />
      <circle cx="60" cy="36" r="28" fill={`url(#${u}sb)`} />
      <path d="M36 28 Q60 42 84 28" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M34 42 Q60 56 86 42" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="48" cy="22" rx="8" ry="4.4" fill="#fff" opacity="0.45" transform="rotate(-30 48 22)" />
      <Ground rx={20} />
    </g>
  ),
  clap: (u) => (
    <g>
      <defs>
        <Lin id={`${u}pk`} stops={SKIN} vertical />
      </defs>
      <g stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round">
        <line x1="60" y1="6" x2="60" y2="20" />
        <line x1="40" y1="12" x2="46" y2="24" />
        <line x1="80" y1="12" x2="74" y2="24" />
      </g>
      <g transform="rotate(-24 42 62)">
        <rect x="26" y="30" width="34" height="58" rx="15" fill={`url(#${u}pk)`} stroke="#b97a4c" strokeWidth="1" />
        <line x1="36" y1="36" x2="36" y2="52" stroke="#b97a4c" strokeWidth="1" />
        <line x1="44" y1="34" x2="44" y2="52" stroke="#b97a4c" strokeWidth="1" />
        <line x1="52" y1="36" x2="52" y2="52" stroke="#b97a4c" strokeWidth="1" />
      </g>
      <g transform="rotate(24 78 62)">
        <rect x="60" y="30" width="34" height="58" rx="15" fill={`url(#${u}pk)`} stroke="#b97a4c" strokeWidth="1" />
        <line x1="68" y1="36" x2="68" y2="52" stroke="#b97a4c" strokeWidth="1" />
        <line x1="76" y1="34" x2="76" y2="52" stroke="#b97a4c" strokeWidth="1" />
        <line x1="84" y1="36" x2="84" y2="52" stroke="#b97a4c" strokeWidth="1" />
      </g>
    </g>
  ),
};

export function DrumArt({ kind, className }: { kind: string; className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  const draw = ART[kind] ?? ART.tom;
  return (
    <svg viewBox="0 0 120 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" className={cn("pointer-events-none", className)}>
      {draw(u)}
    </svg>
  );
}
