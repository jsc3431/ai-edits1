/**
 * 仿真立體樂器圖，座標以琴弦為軸：原點在彈奏區中心，y 軸朝下沿琴弦，
 * 彈奏區上緣是 -L/2，下緣是 +L/2；Wd 是彈奏區橫跨琴弦的寬度。
 */
export interface ArtProps {
  L: number;
  Wd: number;
}

const SIDE_SHADE = "translate(5 9)";

function mix(a: string, b: string, t: number) {
  const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  const c = (i: number) =>
    Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${c(1)}${c(3)}${c(5)}`;
}

/** 疊出側面厚度：由最遠（暗）到最近（亮）一層層往斜下方位移，造成看得到側邊的立體感 */
function Layers({
  n,
  dx,
  dy,
  far,
  near,
  draw,
}: {
  n: number;
  dx: number;
  dy: number;
  far: string;
  near: string;
  draw: (fill: string) => React.ReactNode;
}) {
  return (
    <>
      <g transform={`translate(${(n + 5) * dx} ${(n + 5) * dy})`} opacity="0.3">
        {draw("#000")}
      </g>
      {Array.from({ length: n }, (_, i) => {
        const k = n - i;
        return (
          <g key={k} transform={`translate(${k * dx} ${k * dy})`}>
            {draw(mix(far, near, i / Math.max(1, n - 1)))}
          </g>
        );
      })}
    </>
  );
}

/** 三味線：琴桿長度約為音箱長度的 3 倍，音箱左右兩側是向外微凸的弧形，弦軸把手加長 */
function shamisenDrumPath(w: number, y0: number, h: number, bulge: number) {
  const x = w / 2;
  const y1 = y0 + h;
  return [
    `M${-x + 10} ${y0}`,
    `L${x - 10} ${y0}`,
    `Q${x} ${y0} ${x - 2} ${y0 + 14}`,
    `Q${x + bulge} ${y0 + h / 2} ${x - 2} ${y1 - 14}`,
    `Q${x} ${y1} ${x - 10} ${y1}`,
    `L${-x + 10} ${y1}`,
    `Q${-x} ${y1} ${-x + 2} ${y1 - 14}`,
    `Q${-x - bulge} ${y0 + h / 2} ${-x + 2} ${y0 + 14}`,
    `Q${-x} ${y0} ${-x + 10} ${y0} Z`,
  ].join(" ");
}

function ShamisenPeg({ side, y, edge }: { side: 1 | -1; y: number; edge: number }) {
  // 與琴桿同色的木質弦軸：嵌入琴頭的軸短小（約全長 1/4），外露的平整把手佔約 3/4
  const grip = "M30 -8 L122 -10 Q132 -10 132 0 Q132 10 122 10 L30 8 Z";
  return (
    <g transform={`translate(${side * edge} ${y}) scale(${side} 1)`}>
      <g transform="translate(3 5)" opacity="0.3">
        <rect x={-8} y={-4} width={38} height={8} fill="#000" />
        <path d={grip} fill="#000" />
      </g>
      <rect x={-8} y={-4} width={38} height={8} fill="url(#sa-neck)" stroke="#0e0604" strokeWidth="0.8" />
      <ellipse cx={14} cy={0} rx={3.6} ry={3.1} fill="#050202" stroke="#e8b080" strokeWidth="0.9" opacity="0.95" />
      <path d={grip} fill="#12080a" transform="translate(0 3)" />
      <path d={grip} fill="url(#sa-peg)" stroke="#0e0604" strokeWidth="1" strokeLinejoin="round" />
      <path d="M38 -4 L118 -5" stroke="#e8b080" strokeWidth="1.6" strokeLinecap="round" opacity="0.3" />
    </g>
  );
}

const SHAMISEN_DESIGN_L = 723;

export function ShamisenArt({ L: zoneL, Wd: zoneW }: ArtProps) {
  // 整支三味線（琴頭到音箱）比彈奏區長很多，所以整體等比縮小，讓全貌放得進視窗
  const scale = zoneL / SHAMISEN_DESIGN_L;
  const L = SHAMISEN_DESIGN_L;
  const Wd = zoneW / scale;
  const t = -L / 2;
  const b = L / 2;
  const nw = Wd * 0.8;
  const drumW = 290;
  const drumLen = Math.round(drumW * 0.93);
  const neckLen = drumLen * 3;
  const drumTop = t - 30 + neckLen;
  const neckEnd = drumTop + 60;
  const a = nw * 0.47;
  const hw = a * 1.45;
  const outer = shamisenDrumPath(drumW, drumTop, drumLen, 16);
  const skin = shamisenDrumPath(drumW - 34, drumTop + 17, drumLen - 34, 11);
  const neckD = `M${-a} ${t - 30} L${a} ${t - 30} L${a * 1.12} ${neckEnd - 14} L${a * 0.86} ${neckEnd} L${-a * 0.86} ${neckEnd} L${-a * 1.12} ${neckEnd - 14} Z`;
  const headD = [
    `M${-a} ${t - 28}`,
    `C${-a} ${t - 52} ${-hw} ${t - 56} ${-hw} ${t - 84}`,
    `L${-hw} ${t - 150}`,
    `C${-hw} ${t - 182} ${-hw * 0.6} ${t - 204} ${-hw * 0.1} ${t - 218}`,
    `C${hw * 0.9} ${t - 236} ${hw * 2.2} ${t - 228} ${hw * 2.5} ${t - 190}`,
    `Q${hw * 2.62} ${t - 166} ${hw * 2.3} ${t - 156}`,
    `Q${hw * 2.0} ${t - 164} ${hw * 1.9} ${t - 180}`,
    `C${hw * 1.6} ${t - 204} ${hw * 1.1} ${t - 192} ${hw} ${t - 150}`,
    `L${hw} ${t - 84}`,
    `C${hw} ${t - 56} ${a} ${t - 52} ${a} ${t - 28} Z`,
  ].join(" ");
  const braceD = `M${-a * 0.9} ${drumTop - 150} Q${-a * 0.9} ${drumTop - 30} ${-a * 2.1} ${drumTop + 6} L${a * 2.1} ${drumTop + 6} Q${a * 0.9} ${drumTop - 30} ${a * 0.9} ${drumTop - 150} Z`;
  const bridgeY = drumTop + drumLen * 0.8;
  return (
    <g transform={`scale(${scale})`}>
      <defs>
        <linearGradient id="sa-neck" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2a140a" />
          <stop offset="0.45" stopColor="#7a4422" />
          <stop offset="1" stopColor="#22100a" />
        </linearGradient>
        <linearGradient id="sa-rim" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#4a1e0c" />
          <stop offset="0.25" stopColor="#a8532c" />
          <stop offset="0.75" stopColor="#8a4220" />
          <stop offset="1" stopColor="#2e1208" />
        </linearGradient>
        <radialGradient id="sa-skin" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#fdf8e8" />
          <stop offset="1" stopColor="#d6c7a2" />
        </radialGradient>
        <linearGradient id="sa-peg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3a1c0e" />
          <stop offset="0.4" stopColor="#7a4422" />
          <stop offset="1" stopColor="#22100a" />
        </linearGradient>
        <linearGradient id="sa-side" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2e1208" />
          <stop offset="0.2" stopColor="#8a4220" />
          <stop offset="0.45" stopColor="#c46f3a" />
          <stop offset="0.75" stopColor="#8a4220" />
          <stop offset="1" stopColor="#2e1208" />
        </linearGradient>
      </defs>

      <path d={braceD} fill="#000" opacity="0.3" transform="translate(4 6)" />
      <path d={braceD} fill="url(#sa-neck)" stroke="#0e0604" strokeWidth="2" strokeLinejoin="round" />
      <Layers n={10} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <path d={neckD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={neckD} fill="url(#sa-neck)" stroke="#0e0604" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${-a} ${t - 30} L${-a * 0.6} ${t - 30} L${-a * 0.62} ${neckEnd - 14} L${-a * 1.12} ${neckEnd - 14} Z`} fill="#fff" opacity="0.1" />

      <Layers n={40} dx={0.7} dy={1} far="#1c0a04" near="#b86a36" draw={() => <path d={outer} fill="url(#sa-side)" />} />
      <path d={outer} fill="none" stroke="#12060a" strokeWidth="1.5" strokeLinejoin="round" transform="translate(28 40)" />
      <path d={`M${-drumW / 2 + 6} ${drumTop + drumLen * 0.55} Q${-drumW / 2 - 14} ${drumTop + drumLen * 0.8} ${-drumW / 2 + 6} ${drumTop + drumLen + 6}`} fill="none" stroke="#f2c9a0" strokeWidth="5" strokeLinecap="round" opacity="0.18" transform="translate(14 20)" />
      <path d={outer} fill="url(#sa-rim)" stroke="#1a0a05" strokeWidth="3" strokeLinejoin="round" />
      <path d={shamisenDrumPath(drumW - 8, drumTop + 4, drumLen - 8, 18)} fill="none" stroke="#e8b080" strokeWidth="2" opacity="0.35" />
      <path d={skin} fill="url(#sa-skin)" stroke="#6a5a38" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx={-drumW * 0.16} cy={drumTop + 44} rx={drumW * 0.22} ry={14} fill="#fff" opacity="0.4" />
      <rect x={-drumW * 0.3} y={bridgeY - 30} width={drumW * 0.6} height={78} rx={20} fill="#5a4426" opacity="0.2" />
      <path d={`M${-Wd * 0.4} ${bridgeY + 3} L${Wd * 0.4} ${bridgeY + 3} L${Wd * 0.46} ${bridgeY + 16} L${-Wd * 0.46} ${bridgeY + 16} Z`} fill="#000" opacity="0.3" />
      <path d={`M${-Wd * 0.4} ${bridgeY - 8} L${Wd * 0.4} ${bridgeY - 8} L${Wd * 0.46} ${bridgeY + 10} L${-Wd * 0.46} ${bridgeY + 10} Z`} fill="#2a1a0e" stroke="#0e0804" strokeWidth="1.5" />
      <rect x={-Wd * 0.4} y={bridgeY - 12} width={Wd * 0.8} height={5} rx={1.5} fill="#e2d2a2" stroke="#8a7a56" strokeWidth="0.6" />
      <rect x={-Wd * 0.28} y={b + 22} width={Wd * 0.56} height={12} rx={4} fill="#8a1c1c" stroke="#3a0808" strokeWidth="1" />

      <rect x={-a * 1.1} y={drumTop - 8} width={a * 2.2} height={30} rx={7} fill="#000" opacity="0.35" transform="translate(3 6)" />
      <Layers n={5} dx={1.5} dy={2} far="#12080a" near="#7a4422" draw={(fill) => <rect x={-a * 1.1} y={drumTop - 12} width={a * 2.2} height={28} rx={7} fill={fill} stroke="#0a0402" strokeWidth="0.8" />} />
      <rect x={-a * 1.1} y={drumTop - 12} width={a * 2.2} height={28} rx={7} fill="url(#sa-neck)" stroke="#0e0604" strokeWidth="2" />
      <path d={`M${-a * 0.9} ${drumTop - 6} L${a * 0.9} ${drumTop - 6}`} stroke="#e8b080" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />

      <ShamisenPeg side={-1} y={t - 72} edge={hw} />
      <ShamisenPeg side={1} y={t - 98} edge={hw} />
      <ShamisenPeg side={-1} y={t - 124} edge={hw * 0.97} />

      <Layers n={10} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <path d={headD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={headD} fill="url(#sa-neck)" stroke="#0e0604" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${-hw * 0.75} ${t - 150} C${-hw * 0.7} ${t - 182} ${-hw * 0.3} ${t - 204} ${hw * 0.4} ${t - 220} C${hw * 1.2} ${t - 228} ${hw * 2} ${t - 220} ${hw * 2.3} ${t - 196}`} fill="none" stroke="#e8b080" strokeWidth="2" opacity="0.3" />
      {[
        { s: -1, y: t - 72, x0: -a * 0.5, edge: hw },
        { s: 1, y: t - 98, x0: a * 0.5, edge: hw },
        { s: -1, y: t - 124, x0: 0, edge: hw * 0.97 },
      ].map((p, i) => (
        <path key={i} d={`M${p.x0} ${t - 6} L${p.s * (p.edge + 14)} ${p.y}`} stroke="#efe6cf" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      ))}
      <rect x={-a * 1.05} y={t - 8} width={a * 2.1} height={8} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

function SidePeg({ x, y, dir }: { x: number; y: number; dir: 1 | -1 }) {
  return (
    <g>
      <rect x={dir === 1 ? x : x - 34} y={y - 4} width={34} height={8} rx={2} fill="#3a1c0e" stroke="#0e0604" strokeWidth="1" />
      <ellipse cx={x + dir * 38} cy={y} rx={9} ry={13} fill="#8a5028" stroke="#0e0604" strokeWidth="1.2" />
      <ellipse cx={x + dir * 36} cy={y - 4} rx={3} ry={5} fill="#fff" opacity="0.22" />
    </g>
  );
}

/** 西塔琴：寬指板加大葫蘆共鳴箱，指板上有一排弧形品 */
export function SitarArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const nw = Wd * 1.5;
  const r = 118;
  const gy = b - 16 + r * 0.95;
  const gourd = `M${-r * 0.34} ${b - 16} C${-r * 1.1} ${gy - r * 0.7} ${-r * 1.15} ${gy + r * 0.9} 0 ${gy + r * 0.98} C${r * 1.15} ${gy + r * 0.9} ${r * 1.1} ${gy - r * 0.7} ${r * 0.34} ${b - 16} Z`;
  const neckD = `M${-nw / 2} ${t - 150} L${nw / 2} ${t - 150} L${nw * 0.56} ${b - 6} L${-nw * 0.56} ${b - 6} Z`;
  return (
    <g>
      <defs>
        <radialGradient id="st-gourd" cx="0.38" cy="0.35" r="0.85">
          <stop offset="0" stopColor="#e0a050" />
          <stop offset="0.6" stopColor="#a8601e" />
          <stop offset="1" stopColor="#4a2008" />
        </radialGradient>
        <linearGradient id="st-neck" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#3a1c0a" />
          <stop offset="0.45" stopColor="#8a5028" />
          <stop offset="1" stopColor="#2a1208" />
        </linearGradient>
        <radialGradient id="st-face" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f0d6a0" />
          <stop offset="1" stopColor="#b88a50" />
        </radialGradient>
      </defs>

      <Layers n={18} dx={2.4} dy={3.6} far="#2a1006" near="#b8702a" draw={(fill) => <path d={gourd} fill={fill} stroke="#1a0804" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={gourd} fill="url(#st-gourd)" stroke="#2a1006" strokeWidth="3.5" strokeLinejoin="round" />
      <ellipse cx={0} cy={gy + r * 0.3} rx={r * 0.8} ry={r * 0.66} fill="url(#st-face)" stroke="#5a3a14" strokeWidth="2" />
      <path d={`M${-r * 0.7} ${gy - r * 0.1} Q${-r * 0.95} ${gy + r * 0.5} ${-r * 0.5} ${gy + r * 0.85}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.14" />
      <rect x={-Wd * 0.9} y={b + 12} width={Wd * 1.8} height={9} rx={2} fill="#efe6cf" stroke="#8a7a56" strokeWidth="1" />
      <rect x={-Wd * 0.9} y={b + 20} width={Wd * 1.8} height={5} fill="#000" opacity="0.3" />

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <path d={neckD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={neckD} fill="url(#st-neck)" stroke="#0e0604" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${-nw / 2} ${t - 150} L${-nw * 0.3} ${t - 150} L${-nw * 0.34} ${b - 6} L${-nw * 0.56} ${b - 6} Z`} fill="#fff" opacity="0.1" />
      {Array.from({ length: 14 }, (_, i) => {
        const y = t + (i * L) / 12.5;
        return <path key={i} d={`M${-nw * 0.5} ${y} Q0 ${y - 7} ${nw * 0.5} ${y}`} fill="none" stroke="#e7cf8a" strokeWidth="3" strokeLinecap="round" />;
      })}

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <rect x={-nw * 0.38} y={t - 215} width={nw * 0.76} height={70} rx={14} fill={fill} stroke="#0a0402" strokeWidth="0.8" />} />
      <rect x={-nw * 0.38} y={t - 215} width={nw * 0.76} height={70} rx={14} fill="url(#st-neck)" stroke="#0e0604" strokeWidth="2.5" />
      {[-196, -174, -152].map((dy) => (
        <g key={dy}>
          <SidePeg x={-nw * 0.38} y={t + dy - 18} dir={-1} />
          <SidePeg x={nw * 0.38} y={t + dy - 18} dir={1} />
        </g>
      ))}
      <rect x={-nw * 0.5} y={t - 8} width={nw} height={8} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

/** 琵琶：梨形音箱、琴頸上有高起的品，琴頭向後彎，兩側各兩個弦軸 */
export function PipaArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const nw = Wd * 1.5;
  const top = b - 90;
  const R = 148;
  const bot = b + 262;
  const cy = (top + bot) / 2;
  const body = `M${-Wd * 0.9} ${top} C${-Wd * 1.3} ${top + 80} ${-R * 1.02} ${top + 140} ${-R} ${top + 210} C${-R} ${bot - 20} ${-R * 0.5} ${bot} 0 ${bot} C${R * 0.5} ${bot} ${R} ${bot - 20} ${R} ${top + 210} C${R * 1.02} ${top + 140} ${Wd * 1.3} ${top + 80} ${Wd * 0.9} ${top} Z`;
  const neckD = `M${-nw / 2} ${t - 100} L${nw / 2} ${t - 100} L${nw * 0.58} ${top + 30} L${-nw * 0.58} ${top + 30} Z`;
  const headD = `M${-nw * 0.45} ${t - 98} L${-nw * 0.4} ${t - 190} Q${-nw * 0.4} ${t - 225} ${nw * 0.1} ${t - 230} Q${nw * 0.7} ${t - 232} ${nw * 0.9} ${t - 205} Q${nw * 0.6} ${t - 205} ${nw * 0.4} ${t - 180} L${nw * 0.45} ${t - 98} Z`;
  return (
    <g>
      <defs>
        <radialGradient id="pp-body" cx="0.4" cy="0.35" r="0.85">
          <stop offset="0" stopColor="#8a4a2c" />
          <stop offset="0.6" stopColor="#5a2812" />
          <stop offset="1" stopColor="#2a0e06" />
        </radialGradient>
        <linearGradient id="pp-neck" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2a1008" />
          <stop offset="0.45" stopColor="#6a3420" />
          <stop offset="1" stopColor="#1e0a06" />
        </linearGradient>
      </defs>

      <Layers n={18} dx={2.4} dy={3.6} far="#1c0804" near="#7a3c20" draw={(fill) => <path d={body} fill={fill} stroke="#12060a" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={body} fill="url(#pp-body)" stroke="#1c0804" strokeWidth="3.5" strokeLinejoin="round" />
      <g transform={`translate(0 ${cy}) scale(0.9) translate(0 ${-cy})`}>
        <path d={body} fill="none" stroke="#c9a05a" strokeWidth="2" opacity="0.7" />
      </g>
      <path d={`M${-R * 0.7} ${top + 190} Q${-R * 0.85} ${top + 260} ${-R * 0.5} ${bot - 30}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.12" />
      {[-1, 1].map((s) => (
        <path key={s} d={`M${s * R * 0.45 - 16} ${top + 170} Q${s * R * 0.45} ${top + 196} ${s * R * 0.45 + 16} ${top + 170}`} fill="none" stroke="#0a0402" strokeWidth="9" strokeLinecap="round" />
      ))}
      <rect x={-Wd * 0.95} y={b + 14} width={Wd * 1.9} height={9} rx={2} fill="#f0dcae" stroke="#8a7a56" strokeWidth="1" />
      <rect x={-Wd * 0.95} y={b + 22} width={Wd * 1.9} height={5} fill="#000" opacity="0.3" />
      <rect x={-Wd * 0.8} y={bot - 70} width={Wd * 1.6} height={36} rx={6} fill="#1c0a06" stroke="#c9a05a" strokeWidth="1.5" />

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#6a3420" draw={(fill) => <path d={neckD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={neckD} fill="url(#pp-neck)" stroke="#0e0604" strokeWidth="2" strokeLinejoin="round" />
      {Array.from({ length: 13 }, (_, i) => {
        const y = t + (i * L) / 12.5;
        return (
          <g key={i}>
            <rect x={-nw * 0.58} y={y + 3} width={nw * 1.16} height={7} fill="#000" opacity="0.3" />
            <rect x={-nw * 0.58} y={y - 4} width={nw * 1.16} height={8} rx={2} fill="#f0dcae" stroke="#8a7a56" strokeWidth="0.8" />
          </g>
        );
      })}

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#6a3420" draw={(fill) => <path d={headD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={headD} fill="url(#pp-neck)" stroke="#0e0604" strokeWidth="2.5" strokeLinejoin="round" />
      {[-150, -184].map((dy) => (
        <g key={dy}>
          <SidePeg x={-nw * 0.42} y={t + dy} dir={-1} />
          <SidePeg x={nw * 0.42} y={t + dy} dir={1} />
        </g>
      ))}
      <rect x={-nw * 0.5} y={t - 8} width={nw} height={8} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

/** 月琴：滿月形的圓共鳴箱，琴頸短，品高起，琴頭兩側各兩個弦軸 */
export function YueqinArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const nw = Wd * 1.7;
  const R = 196;
  const cy = b + 135;
  const neckD = `M${-nw / 2} ${t - 120} L${nw / 2} ${t - 120} L${nw * 0.58} ${b - 20} L${-nw * 0.58} ${b - 20} Z`;
  return (
    <g>
      <defs>
        <radialGradient id="yq-body" cx="0.38" cy="0.32" r="0.9">
          <stop offset="0" stopColor="#e2a85a" />
          <stop offset="0.6" stopColor="#b0682a" />
          <stop offset="1" stopColor="#5a2c0e" />
        </radialGradient>
        <linearGradient id="yq-neck" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2e160a" />
          <stop offset="0.45" stopColor="#7a4422" />
          <stop offset="1" stopColor="#24100a" />
        </linearGradient>
      </defs>

      <Layers n={20} dx={2.4} dy={3.6} far="#2a1006" near="#b8702a" draw={(fill) => <circle cx={0} cy={cy} r={R} fill={fill} stroke="#1a0804" strokeWidth="0.8" />} />
      <circle cx={0} cy={cy} r={R} fill="url(#yq-body)" stroke="#2a1006" strokeWidth="3.5" />
      <circle cx={0} cy={cy} r={R - 18} fill="none" stroke="#4a2c12" strokeWidth="5" />
      <circle cx={0} cy={cy} r={R - 28} fill="none" stroke="#f0d49a" strokeWidth="1.5" opacity="0.5" />
      <path d={`M${-R * 0.7} ${cy - R * 0.2} Q${-R * 0.85} ${cy + R * 0.3} ${-R * 0.5} ${cy + R * 0.7}`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.14" />
      {[-1, 1].map((s) => (
        <ellipse key={s} cx={s * R * 0.38} cy={cy + R * 0.45} rx={9} ry={20} transform={`rotate(${-s * 18} ${s * R * 0.38} ${cy + R * 0.45})`} fill="#0a0402" stroke="#4a2c12" strokeWidth="1.5" />
      ))}
      <rect x={-Wd * 0.95} y={b + 14} width={Wd * 1.9} height={9} rx={2} fill="#efe6cf" stroke="#8a7a56" strokeWidth="1" />
      <rect x={-Wd * 0.95} y={b + 22} width={Wd * 1.9} height={5} fill="#000" opacity="0.3" />

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <path d={neckD} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={neckD} fill="url(#yq-neck)" stroke="#0e0604" strokeWidth="2" strokeLinejoin="round" />
      {Array.from({ length: 10 }, (_, i) => {
        const y = t + (i * L) / 9.5;
        return (
          <g key={i}>
            <rect x={-nw * 0.58} y={y + 3} width={nw * 1.16} height={7} fill="#000" opacity="0.3" />
            <rect x={-nw * 0.58} y={y - 4} width={nw * 1.16} height={8} rx={2} fill="#efe6cf" stroke="#8a7a56" strokeWidth="0.8" />
          </g>
        );
      })}

      <Layers n={8} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <path d={`M${-nw * 0.42} ${t - 118} L${-nw * 0.55} ${t - 200} Q${-nw * 0.55} ${t - 258} 0 ${t - 262} Q${nw * 0.55} ${t - 258} ${nw * 0.55} ${t - 200} L${nw * 0.42} ${t - 118} Z`} fill={fill} stroke="#0a0402" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={`M${-nw * 0.42} ${t - 118} L${-nw * 0.55} ${t - 200} Q${-nw * 0.55} ${t - 258} 0 ${t - 262} Q${nw * 0.55} ${t - 258} ${nw * 0.55} ${t - 200} L${nw * 0.42} ${t - 118} Z`} fill="url(#yq-neck)" stroke="#0e0604" strokeWidth="2.5" strokeLinejoin="round" />
      <SidePeg x={-nw * 0.5} y={t - 170} dir={-1} />
      <SidePeg x={-nw * 0.52} y={t - 214} dir={-1} />
      <SidePeg x={nw * 0.5} y={t - 192} dir={1} />
      <SidePeg x={nw * 0.52} y={t - 236} dir={1} />
      <rect x={-nw * 0.5} y={t - 8} width={nw} height={8} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

export function MorinKhuurArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const nw = Wd * 0.85;
  const bodyTop = b - 10;
  const bodyH = L * 0.42;
  const topHalf = Wd * 0.7;
  const botHalf = Wd * 1.25;
  const bodyPath = `M${-topHalf} ${bodyTop} L${topHalf} ${bodyTop} L${botHalf} ${bodyTop + bodyH - 14} Q${botHalf} ${bodyTop + bodyH} ${botHalf - 14} ${bodyTop + bodyH} L${-botHalf + 14} ${bodyTop + bodyH} Q${-botHalf} ${bodyTop + bodyH} ${-botHalf} ${bodyTop + bodyH - 14} Z`;
  return (
    <g>
      <defs>
        <linearGradient id="mk-neck" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2a140a" />
          <stop offset="0.5" stopColor="#6e3a1a" />
          <stop offset="1" stopColor="#22100a" />
        </linearGradient>
        <linearGradient id="mk-body" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#b8672e" />
          <stop offset="0.55" stopColor="#8a4220" />
          <stop offset="1" stopColor="#4a1e0c" />
        </linearGradient>
      </defs>

      <Layers n={18} dx={2.6} dy={3.8} far="#2a1006" near="#b86a36" draw={(fill) => <path d={bodyPath} fill={fill} stroke="#1a0804" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={bodyPath} fill="url(#mk-body)" stroke="#2a1006" strokeWidth="3.5" strokeLinejoin="round" />
      <path d={bodyPath} fill="none" stroke="#d9a441" strokeWidth="2" strokeDasharray="5 7" transform="translate(0 0)" opacity="0.7" />
      <path d={`M${-topHalf * 0.6} ${bodyTop + 24} L${topHalf * 0.6} ${bodyTop + 24} L${botHalf * 0.7} ${bodyTop + bodyH - 28} L${-botHalf * 0.7} ${bodyTop + bodyH - 28} Z`} fill="#fff" opacity="0.06" />
      <path d={`M${-Wd * 0.62} ${bodyTop + bodyH * 0.35} q10 ${bodyH * 0.14} 4 ${bodyH * 0.28} M${Wd * 0.62} ${bodyTop + bodyH * 0.35} q-10 ${bodyH * 0.14} -4 ${bodyH * 0.28}`} fill="none" stroke="#1a0a05" strokeWidth="5" strokeLinecap="round" />
      <rect x={-Wd * 0.5} y={bodyTop + bodyH * 0.55} width={Wd} height={8} rx={2} fill="#2a1a0e" />
      <rect x={-Wd * 0.5} y={bodyTop + bodyH * 0.55 - 3} width={Wd} height={3} fill="#e8dcb0" />
      <rect x={-Wd * 0.22} y={bodyTop + bodyH - 36} width={Wd * 0.44} height={14} rx={4} fill="#1a0a05" />

      <Layers n={12} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <rect x={-nw / 2} y={t - 40} width={nw} height={b - t + 50} rx={5} fill={fill} stroke="#0a0402" strokeWidth="0.8" />} />
      <rect x={-nw / 2} y={t - 40} width={nw} height={b - t + 50} rx={5} fill="url(#mk-neck)" stroke="#0e0604" strokeWidth="2" />
      <rect x={-nw / 2} y={t - 40} width={nw * 0.18} height={b - t + 50} fill="#fff" opacity="0.1" />

      <Layers n={12} dx={2} dy={3} far="#12080a" near="#7a4422" draw={(fill) => <rect x={-nw * 0.62} y={t - 110} width={nw * 1.24} height={74} rx={10} fill={fill} stroke="#0a0402" strokeWidth="0.8" />} />
      <rect x={-nw * 0.62} y={t - 110} width={nw * 1.24} height={74} rx={10} fill="url(#mk-neck)" stroke="#0e0604" strokeWidth="2.5" />
      <rect x={-nw * 0.62 - 26} y={t - 92} width={26} height={12} fill="#d9a441" stroke="#6a4a14" strokeWidth="1.2" />
      <rect x={nw * 0.62} y={t - 66} width={26} height={12} fill="#d9a441" stroke="#6a4a14" strokeWidth="1.2" />
      <ellipse cx={-nw * 0.62 - 30} cy={t - 86} rx={8} ry={12} fill="#d9a441" stroke="#6a4a14" strokeWidth="1.2" />
      <ellipse cx={nw * 0.62 + 30} cy={t - 60} rx={8} ry={12} fill="#d9a441" stroke="#6a4a14" strokeWidth="1.2" />

      <polygon
        points={`${-14},${t - 108} ${-18},${t - 140} ${-10},${t - 162} ${-18},${t - 192} ${-2},${t - 174} ${8},${t - 196} ${14},${t - 168} ${30},${t - 148} ${34},${t - 124} ${24},${t - 108}`}
        fill="url(#mk-neck)"
        stroke="#0e0604"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx={14} cy={t - 142} r={3} fill="#d9a441" />
      <path d={`M${-8} ${t - 150} Q${-2} ${t - 122} ${6} ${t - 110}`} fill="none" stroke="#d9a441" strokeWidth="2" opacity="0.7" />
      <rect x={-nw / 2} y={t - 6} width={nw} height={7} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

export function ErhuArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const pw = Wd * 0.6;
  const r = Wd * 1.3;
  const barrel = `${-r * 0.62},${b - 10} ${r * 0.62},${b - 10} ${r},${b + 50} ${r * 0.62},${b + 110} ${-r * 0.62},${b + 110} ${-r},${b + 50}`;
  return (
    <g>
      <defs>
        <linearGradient id="eh-pole" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1c0e12" />
          <stop offset="0.5" stopColor="#5a2e2c" />
          <stop offset="1" stopColor="#180a0e" />
        </linearGradient>
        <radialGradient id="eh-skin" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#d8c498" />
          <stop offset="1" stopColor="#9a7e4e" />
        </radialGradient>
      </defs>

      <rect x={-pw / 2} y={t - 300} width={pw} height={L + 380} rx={pw / 2} fill="#000" opacity="0.28" transform="translate(4 6)" />
      <rect x={-pw / 2} y={t - 300} width={pw} height={L + 380} rx={pw / 2} fill="url(#eh-pole)" stroke="#0a0406" strokeWidth="2" />
      <rect x={-pw / 2} y={t - 300} width={pw * 0.2} height={L + 380} fill="#fff" opacity="0.1" />
      <path d={`M${-pw * 0.9} ${t - 300} Q0 ${t - 372} ${pw * 0.9} ${t - 300} Q0 ${t - 270} ${-pw * 0.9} ${t - 300} Z`} fill="url(#eh-pole)" stroke="#0a0406" strokeWidth="2" />

      <Layers n={18} dx={2.6} dy={3.8} far="#12060a" near="#8a4a3e" draw={(fill) => <polygon points={barrel} fill={fill} stroke="#0a0406" strokeWidth="0.8" strokeLinejoin="round" />} />
      <polygon points={barrel} fill="url(#eh-pole)" stroke="#0a0406" strokeWidth="3" strokeLinejoin="round" />
      <polygon points={`${-r * 0.5},${b - 2} ${r * 0.5},${b - 2} ${r * 0.86},${b + 50} ${r * 0.5},${b + 102} ${-r * 0.5},${b + 102} ${-r * 0.86},${b + 50}`} fill="url(#eh-skin)" stroke="#4a3818" strokeWidth="1.5" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${-r * 0.7 + i * r * 0.28} ${b + 10} l${r * 0.1} ${r * 0.1} l${-r * 0.1} ${r * 0.1}`} fill="none" stroke="#5a4420" strokeWidth="1.2" opacity="0.5" />
      ))}
      <rect x={-r * 0.34} y={b + 34} width={r * 0.68} height={6} rx={2} fill="#2a1a0e" />
      <rect x={-r * 0.34} y={b + 30} width={r * 0.68} height={3} fill="#e8dcb0" />

      {[t - 210, t - 172].map((y, i) => (
        <g key={y}>
          <rect x={i === 0 ? -pw / 2 - 34 : pw / 2} y={y - 5} width={34} height={10} fill="#3a1a1e" stroke="#0a0406" strokeWidth="1" />
          <ellipse cx={i === 0 ? -pw / 2 - 38 : pw / 2 + 38} cy={y} rx={9} ry={13} fill="#4a2428" stroke="#0a0406" strokeWidth="1" />
        </g>
      ))}
      <circle cx={0} cy={t - 18} r={pw * 0.62} fill="none" stroke="#e8dcb0" strokeWidth="3" />
      <rect x={-pw * 0.55} y={t - 4} width={pw * 1.1} height={6} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />
    </g>
  );
}

export function CelloArt({ L, Wd }: ArtProps) {
  const t = -L / 2;
  const b = L / 2;
  const y0 = b - 60;
  const body =
    `M-58 ${y0} Q-104 ${y0 + 10} -108 ${y0 + 80} Q-108 ${y0 + 132} -80 ${y0 + 152} Q-68 ${y0 + 172} -95 ${y0 + 202} Q-142 ${y0 + 250} -126 ${y0 + 305} Q-92 ${y0 + 340} 0 ${y0 + 340} ` +
    `Q92 ${y0 + 340} 126 ${y0 + 305} Q142 ${y0 + 250} 95 ${y0 + 202} Q68 ${y0 + 172} 80 ${y0 + 152} Q108 ${y0 + 132} 108 ${y0 + 80} Q104 ${y0 + 10} 58 ${y0} Z`;
  const fTop = y0 + 120;
  return (
    <g>
      <defs>
        <radialGradient id="ce-body" cx="0.4" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#d98a3c" />
          <stop offset="0.6" stopColor="#a8501c" />
          <stop offset="1" stopColor="#5a1e0a" />
        </radialGradient>
        <linearGradient id="ce-ebony" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1a1410" />
          <stop offset="0.5" stopColor="#3a2e26" />
          <stop offset="1" stopColor="#0e0a08" />
        </linearGradient>
      </defs>

      <Layers n={20} dx={2.6} dy={3.8} far="#2a0e04" near="#c06a2a" draw={(fill) => <path d={body} fill={fill} stroke="#1a0804" strokeWidth="0.8" strokeLinejoin="round" />} />
      <path d={body} fill="url(#ce-body)" stroke="#2a0e04" strokeWidth="3.5" strokeLinejoin="round" />
      <path d={body} fill="none" stroke="#1a0804" strokeWidth="1.4" transform="scale(0.94)" opacity="0.5" />
      <path d={`M-44 ${y0 + 20} Q-70 ${y0 + 80} -40 ${y0 + 110}`} fill="none" stroke="#fff" strokeWidth="6" opacity="0.14" strokeLinecap="round" />
      {[-1, 1].map((s) => (
        <path key={s} d={`M${s * 36} ${fTop} q${s * 12} 8 ${s * 4} 30 q${-s * 8} 18 ${s * 2} 36 q${s * 6} 12 ${s * 18} 4 q${-s * 10} -8 ${-s * 4} -34 q${s * 10} -18 ${-s * 2} -28 q${-s * 6} -8 ${-s * 18} -8 Z`} fill="#150804" />
      ))}
      <path d={`M-32 ${y0 + 160} L32 ${y0 + 160} L28 ${y0 + 170} L-28 ${y0 + 170} Z`} fill="#e8d4a4" stroke="#6a5028" strokeWidth="1.2" />
      <path d={`M-18 ${y0 + 206} L18 ${y0 + 206} L24 ${y0 + 290} L-24 ${y0 + 290} Z`} fill="url(#ce-ebony)" stroke="#000" strokeWidth="1.2" />
      <line x1={0} y1={y0 + 340} x2={0} y2={y0 + 376} stroke="#8a8a8a" strokeWidth="4" strokeLinecap="round" />

      <polygon points={`${-Wd * 0.4},${t - 10} ${Wd * 0.4},${t - 10} ${Wd * 0.58},${b + 20} ${-Wd * 0.58},${b + 20}`} fill="#000" opacity="0.3" transform="translate(4 6)" />
      <polygon points={`${-Wd * 0.4},${t - 10} ${Wd * 0.4},${t - 10} ${Wd * 0.58},${b + 20} ${-Wd * 0.58},${b + 20}`} fill="url(#ce-ebony)" stroke="#000" strokeWidth="1.5" />
      <rect x={-Wd * 0.4} y={t - 14} width={Wd * 0.8} height={6} rx={2} fill="#efe6cf" stroke="#9b9278" strokeWidth="1" />

      <rect x={-Wd * 0.34} y={t - 134} width={Wd * 0.68} height={124} rx={8} fill="url(#ce-body)" stroke="#2a0e04" strokeWidth="2.5" />
      {[t - 112, t - 78].map((y) => (
        <g key={y}>
          <rect x={-Wd * 0.34 - 22} y={y - 5} width={22} height={10} fill="url(#ce-ebony)" />
          <ellipse cx={-Wd * 0.34 - 26} cy={y} rx={8} ry={12} fill="url(#ce-ebony)" stroke="#000" strokeWidth="1" />
          <rect x={Wd * 0.34} y={y + 17} width={22} height={10} fill="url(#ce-ebony)" />
          <ellipse cx={Wd * 0.34 + 26} cy={y + 22} rx={8} ry={12} fill="url(#ce-ebony)" stroke="#000" strokeWidth="1" />
        </g>
      ))}
      <circle cx={0} cy={t - 160} r={26} fill="url(#ce-body)" stroke="#2a0e04" strokeWidth="2.5" />
      <path d={`M0 ${t - 160} m-4 0 a4 4 0 1 1 4 4 a10 10 0 1 1 -10 -10 a16 16 0 1 1 16 16`} fill="none" stroke="#2a0e04" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}
