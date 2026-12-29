import type { Instrument } from "./catalog";

let shared: AudioContext | null = null;

export function getAudio(): AudioContext {
  if (!shared) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      shared = new Ctor({ latencyHint: "interactive" });
    } catch {
      shared = new Ctor();
    }
  }
  if (shared.state === "suspended") void shared.resume();
  return shared;
}

let keepAliveFor: AudioContext | null = null;

export function warmAudio(): void {
  const c = getAudio();
  void c.resume();
  const src = c.createBufferSource();
  src.buffer = c.createBuffer(1, 1, c.sampleRate);
  src.connect(c.destination);
  src.start(0);
  // 手機的音訊輸出沒有聲音時會進入省電狀態，第一下敲擊要等它醒來；放一個聽不到的持續訊號讓它保持清醒。
  if (keepAliveFor !== c) {
    keepAliveFor = c;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = 30;
    g.gain.value = 0.00005;
    o.connect(g);
    g.connect(c.destination);
    o.start();
  }
}

export function audioToPerf(c: AudioContext, t: number): number {
  const ts = typeof c.getOutputTimestamp === "function" ? c.getOutputTimestamp() : undefined;
  if (ts && ts.contextTime && ts.performanceTime) return ts.performanceTime + (t - ts.contextTime) * 1000;
  const latency = (c.outputLatency || c.baseLatency || 0) * 1000;
  return performance.now() + (t - c.currentTime) * 1000 + latency;
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(c: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(c, b);
  }
  return b;
}

export interface LayerSpec {
  tone?: [number, number, number, OscillatorType?];
  noise?: { f: number; f2?: number; type: BiquadFilterType; q?: number; dur: number; atk?: number };
  vol: number;
  at?: number;
  extra?: LayerSpec[];
}

export const PERC: Record<string, LayerSpec> = {
  kick: {
    tone: [170, 46, 0.34],
    vol: 1.35,
    extra: [
      { tone: [56, 38, 0.72], vol: 0.85 },
      { tone: [240, 95, 0.14, "triangle"], vol: 0.6 },
      { tone: [105, 62, 0.26, "triangle"], vol: 0.5 },
      { noise: { f: 3200, type: "bandpass", q: 0.9, dur: 0.02 }, vol: 0.55 },
      { noise: { f: 900, type: "lowpass", dur: 0.05 }, vol: 0.3 },
    ],
  },
  snare: {
    tone: [190, 150, 0.1, "triangle"],
    noise: { f: 1500, type: "highpass", dur: 0.2 },
    vol: 0.55,
    extra: [
      { tone: [330, 240, 0.07, "triangle"], vol: 0.25 },
      { noise: { f: 5200, type: "bandpass", q: 0.6, dur: 0.26 }, vol: 0.22 },
      { noise: { f: 3000, type: "bandpass", q: 1, dur: 0.012 }, vol: 0.3 },
    ],
  },
  hat: {
    noise: { f: 7500, type: "highpass", dur: 0.045 },
    vol: 0.6,
    extra: [
      { tone: [8300, 8300, 0.04, "square"], vol: 0.13 },
      { tone: [5400, 5400, 0.04, "square"], vol: 0.13 },
      { tone: [6900, 6900, 0.04, "square"], vol: 0.13 },
    ],
  },
  tom: {
    tone: [200, 110, 0.3],
    vol: 0.8,
    extra: [
      { tone: [310, 180, 0.16], vol: 0.3 },
      { noise: { f: 2500, type: "bandpass", q: 1, dur: 0.02 }, vol: 0.18 },
    ],
  },
  tomlow: {
    tone: [110, 55, 0.6],
    vol: 1,
    extra: [
      { tone: [165, 82, 0.32], vol: 0.35 },
      { noise: { f: 1800, type: "bandpass", q: 1, dur: 0.02 }, vol: 0.18 },
    ],
  },
  drumdeep: {
    tone: [130, 70, 0.55],
    noise: { f: 500, type: "lowpass", dur: 0.12 },
    vol: 0.9,
    extra: [
      { tone: [195, 100, 0.3], vol: 0.3 },
      { noise: { f: 3200, type: "bandpass", q: 1, dur: 0.02 }, vol: 0.16 },
    ],
  },
  wood: {
    tone: [900, 700, 0.08, "triangle"],
    vol: 0.65,
    extra: [
      { tone: [1350, 1000, 0.05], vol: 0.25 },
      { noise: { f: 2200, type: "bandpass", q: 1.5, dur: 0.015 }, vol: 0.2 },
    ],
  },
  woodhi: {
    tone: [1500, 1200, 0.06, "triangle"],
    noise: { f: 3000, type: "bandpass", dur: 0.03 },
    vol: 0.55,
    extra: [{ tone: [2250, 1800, 0.04], vol: 0.2 }],
  },
  click: { tone: [1800, 1800, 0.03, "square"], vol: 0.3 },
  tick: { tone: [1200, 1200, 0.04, "sine"], vol: 0.5 },
  gong: {
    tone: [190, 180, 2.6],
    noise: { f: 900, type: "bandpass", q: 0.8, dur: 1.4 },
    vol: 0.5,
    extra: [
      { tone: [300, 292, 2.2], vol: 0.3 },
      { tone: [437, 430, 1.8], vol: 0.2 },
      { tone: [590, 580, 1.4], vol: 0.14 },
      { tone: [800, 790, 1.0], vol: 0.08 },
      { noise: { f: 2500, type: "bandpass", q: 0.7, dur: 0.5, atk: 0.05 }, vol: 0.1 },
    ],
  },
  gonghi: {
    tone: [420, 400, 1.4],
    noise: { f: 1500, type: "bandpass", dur: 0.7 },
    vol: 0.42,
    extra: [
      { tone: [660, 640, 1.1], vol: 0.25 },
      { tone: [960, 940, 0.8], vol: 0.15 },
      { tone: [1300, 1280, 0.5], vol: 0.08 },
    ],
  },
  cymbal: {
    noise: { f: 3800, type: "highpass", dur: 1.1 },
    vol: 0.14,
    extra: [
      { noise: { f: 7000, type: "bandpass", q: 0.8, dur: 0.8 }, vol: 0.1 },
      { tone: [3400, 3400, 0.9], vol: 0.025 },
      { tone: [4700, 4700, 0.8], vol: 0.025 },
      { tone: [6100, 6100, 0.7], vol: 0.025 },
      { tone: [8000, 8000, 0.6], vol: 0.02 },
    ],
  },
  clap: {
    noise: { f: 1300, type: "bandpass", q: 1.2, dur: 0.016 },
    vol: 0.45,
    extra: [
      { noise: { f: 1300, type: "bandpass", q: 1.2, dur: 0.016 }, vol: 0.4, at: 0.011 },
      { noise: { f: 1300, type: "bandpass", q: 1.2, dur: 0.016 }, vol: 0.4, at: 0.022 },
      { noise: { f: 1500, type: "bandpass", q: 1, dur: 0.14 }, vol: 0.4, at: 0.032 },
    ],
  },
  shaker: { noise: { f: 5500, type: "bandpass", q: 2, dur: 0.075, atk: 0.012 }, vol: 0.15 },
  cowbell: {
    tone: [587, 580, 0.3, "square"],
    vol: 0.2,
    extra: [
      { tone: [845, 838, 0.3, "square"], vol: 0.2 },
      { noise: { f: 3500, type: "bandpass", q: 2, dur: 0.01 }, vol: 0.15 },
    ],
  },
  bongo: {
    tone: [330, 260, 0.14],
    vol: 0.7,
    extra: [
      { tone: [520, 400, 0.06], vol: 0.22 },
      { noise: { f: 3200, type: "bandpass", q: 1.2, dur: 0.02 }, vol: 0.22 },
    ],
  },
  conga: {
    tone: [220, 170, 0.24],
    vol: 0.75,
    extra: [
      { tone: [330, 230, 0.1], vol: 0.25 },
      { noise: { f: 2800, type: "bandpass", q: 1.2, dur: 0.02 }, vol: 0.2 },
    ],
  },
  triangle: {
    tone: [3200, 3200, 1.3],
    vol: 0.2,
    extra: [
      { tone: [8640, 8640, 0.7], vol: 0.07 },
      { tone: [5600, 5600, 0.9], vol: 0.06 },
      { noise: { f: 6500, type: "highpass", dur: 0.01 }, vol: 0.12 },
    ],
  },
  tambo: {
    noise: { f: 8000, type: "highpass", dur: 0.12 },
    vol: 0.11,
    extra: [
      { noise: { f: 8000, type: "highpass", dur: 0.1 }, vol: 0.1, at: 0.012 },
      { noise: { f: 8000, type: "highpass", dur: 0.1 }, vol: 0.09, at: 0.026 },
      { tone: [3500, 3500, 0.07, "triangle"], vol: 0.08 },
    ],
  },
  chime: {
    tone: [2400, 2400, 1.7],
    vol: 0.2,
    extra: [
      { tone: [6624, 6624, 0.9], vol: 0.07 },
      { tone: [12960, 12960, 0.5], vol: 0.03 },
    ],
  },
  tabla: {
    tone: [260, 230, 0.22],
    vol: 0.7,
    extra: [
      { tone: [390, 300, 0.12], vol: 0.28 },
      { noise: { f: 3000, type: "bandpass", q: 1.5, dur: 0.02 }, vol: 0.18 },
    ],
  },
  ban: {
    noise: { f: 2500, type: "bandpass", q: 2, dur: 0.04 },
    tone: [1100, 900, 0.04, "square"],
    vol: 0.45,
    extra: [{ noise: { f: 1800, type: "bandpass", q: 1.5, dur: 0.03 }, vol: 0.25, at: 0.008 }],
  },
};

export function playLayer(
  c: BaseAudioContext,
  dest: AudioNode,
  t: number,
  spec: LayerSpec,
  vel = 1,
  pitchMul = 1,
) {
  if (spec.tone) {
    const [f0, f1, dur, type = "sine"] = spec.tone;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0 * pitchMul, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * pitchMul), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(spec.vol * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  if (spec.noise) {
    const n = spec.noise;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = n.type;
    f.frequency.setValueAtTime(n.f, t);
    if (n.f2) f.frequency.exponentialRampToValueAtTime(n.f2, t + n.dur);
    f.Q.value = n.q ?? 0.7;
    const g = c.createGain();
    const peak = spec.vol * vel;
    if (n.atk) {
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + n.atk);
    } else {
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.003);
    }
    g.gain.exponentialRampToValueAtTime(0.001, t + n.dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t, Math.random());
    src.stop(t + n.dur + 0.02);
  }
  if (spec.extra) {
    for (const e of spec.extra) playLayer(c, dest, t + (e.at ?? 0), e, vel, pitchMul);
  }
}

const STEADY_PERC = new Set(["click", "tick"]);

export function playPerc(c: BaseAudioContext, dest: AudioNode, kind: string, t: number, vel = 1, pitchMul = 1) {
  const spec = PERC[kind] ?? PERC.wood;
  if (STEADY_PERC.has(kind)) {
    playLayer(c, dest, t, spec, vel, pitchMul);
    return;
  }
  const humanVel = vel * (0.92 + Math.random() * 0.16);
  const humanPitch = pitchMul * (1 + (Math.random() - 0.5) * 0.02);
  playLayer(c, dest, t, spec, humanVel, humanPitch);
}

interface VoiceParams {
  wave: OscillatorType;
  wave2?: OscillatorType;
  ratio2?: number;
  mix2?: number;
  a: number;
  r?: number;
  decay?: number;
  lp?: number;
  vib?: number;
  drop?: number;
}

const VOICES: Record<string, VoiceParams> = {
  pluck: { wave: "triangle", wave2: "sine", ratio2: 2, mix2: 0.4, a: 0.004, decay: 1.1, lp: 3500 },
  bow: { wave: "sawtooth", a: 0.09, r: 0.15, lp: 1200, vib: 7 },
  wind: { wave: "sine", wave2: "triangle", ratio2: 2, mix2: 0.15, a: 0.06, r: 0.1, vib: 5 },
  reed: { wave: "triangle", wave2: "sawtooth", ratio2: 1.003, mix2: 0.3, a: 0.03, r: 0.08, lp: 1100, vib: 4 },
  brass: { wave: "sawtooth", a: 0.07, r: 0.1, lp: 900 },
  key: { wave: "triangle", wave2: "sine", ratio2: 2, mix2: 0.5, a: 0.003, decay: 1.6, lp: 5000 },
  organ: { wave: "sine", wave2: "sine", ratio2: 2, mix2: 0.5, a: 0.02, r: 0.06 },
  mallet: { wave: "sine", wave2: "sine", ratio2: 4, mix2: 0.25, a: 0.002, decay: 0.5 },
  bell: { wave: "sine", wave2: "sine", ratio2: 2.76, mix2: 0.4, a: 0.002, decay: 2 },
  timp: { wave: "sine", a: 0.002, decay: 0.8, drop: 0.85 },
  synth: { wave: "sawtooth", a: 0.02, r: 0.1, lp: 1400 },
};

interface Timbre {
  partials?: number[];
  modes?: [ratio: number, gain: number, decayMul: number][];
  gain?: number;
  a: number;
  d?: number;
  s?: number;
  r?: number;
  ring?: boolean;
  dscale?: number;
  lp?: [startMul: number, endMul: number, seconds: number];
  q?: number;
  vib?: [rate: number, cents: number, delay: number];
  unison?: number;
  drop?: [mul: number, seconds: number];
  breath?: [gain: number, freqMul: number];
  strike?: { f: number; q?: number; dur: number; gain: number };
  formants?: [freq: number, q: number, gain: number][];
  fmix?: number;
}

const sawN = (n: number, p = 1) => Array.from({ length: n }, (_, i) => 1 / (i + 1) ** p);
const oddN = (n: number, p = 1) =>
  Array.from({ length: n }, (_, i) => ((i + 1) % 2 === 1 ? 1 / (i + 1) ** p : 0));
const clampHz = (x: number) => Math.min(18000, Math.max(80, x));

const FLUTE: Timbre = {
  partials: [1, 0.4, 0.15, 0.06, 0.03],
  a: 0.07, d: 0.1, s: 0.9, r: 0.12,
  lp: [6, 3, 0.3], vib: [5, 14, 0.25], breath: [0.2, 3],
};
const CLARINET: Timbre = {
  partials: oddN(11, 1.1),
  a: 0.04, d: 0.1, s: 0.95, r: 0.1,
  lp: [5, 2.5, 0.2], vib: [5, 6, 0.4], breath: [0.08, 3],
};
const OBOE: Timbre = {
  partials: [1, 0.9, 0.7, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1],
  a: 0.04, d: 0.1, s: 0.95, r: 0.1,
  lp: [8, 5, 0.3], vib: [5.5, 12, 0.3],
  formants: [[1300, 3, 1], [2800, 4, 0.5]], fmix: 0.7,
};
const TRUMPET: Timbre = {
  partials: sawN(18, 0.9),
  a: 0.045, d: 0.12, s: 0.85, r: 0.1,
  lp: [1.5, 7, 0.08], vib: [5.5, 10, 0.4],
  formants: [[1200, 2, 1], [2500, 2, 0.5]], fmix: 0.4,
};
const VIOLIN: Timbre = {
  partials: sawN(24, 0.9),
  a: 0.09, d: 0.15, s: 0.9, r: 0.12,
  lp: [4, 6, 0.2], vib: [6, 20, 0.2], unison: 4,
  formants: [[300, 4, 0.8], [550, 4, 0.6], [2800, 3, 0.5]], fmix: 0.4,
};
const ERHU: Timbre = {
  partials: sawN(18, 1.1),
  a: 0.08, d: 0.15, s: 0.9, r: 0.12,
  lp: [3, 4, 0.2], vib: [5.5, 30, 0.15], breath: [0.06, 4],
  formants: [[700, 3, 1], [1400, 4, 0.9], [2200, 3, 0.5]], fmix: 0.65,
};
const ZHENG: Timbre = {
  partials: sawN(16, 0.9),
  a: 0.002, d: 1.8, ring: true, dscale: 0.5,
  lp: [9, 2, 0.35], strike: { f: 3000, q: 1, dur: 0.02, gain: 0.25 },
};
const PIPA: Timbre = {
  partials: sawN(18, 0.85),
  a: 0.002, d: 0.9, ring: true,
  lp: [12, 3, 0.15], strike: { f: 3500, q: 1, dur: 0.015, gain: 0.35 },
  formants: [[1500, 2, 1]], fmix: 0.3,
};
const GUITAR: Timbre = {
  partials: sawN(10, 1),
  a: 0.003, d: 1.6, ring: true,
  lp: [6, 2, 0.25], strike: { f: 1500, q: 1, dur: 0.02, gain: 0.2 },
  formants: [[200, 3, 0.6], [400, 3, 0.5]], fmix: 0.25,
};
const PIANO: Timbre = {
  partials: [1, 0.62, 0.4, 0.3, 0.2, 0.14, 0.1, 0.07, 0.05, 0.035, 0.025],
  a: 0.003, d: 3.2, r: 0.25, dscale: 0.65, unison: 3,
  lp: [7, 1.8, 0.9], strike: { f: 1800, q: 0.8, dur: 0.018, gain: 0.35 },
};
const MARIMBA: Timbre = {
  modes: [[1, 1, 1], [4, 0.5, 4], [10, 0.12, 8]],
  a: 0.002, d: 0.7, ring: true, dscale: 0.7,
  strike: { f: 1200, q: 1, dur: 0.015, gain: 0.25 },
};
const GLOCK: Timbre = {
  modes: [[1, 1, 1], [2.76, 0.3, 2], [5.4, 0.2, 3], [8.9, 0.1, 4]],
  a: 0.002, d: 2.2, ring: true,
  strike: { f: 5000, q: 1, dur: 0.012, gain: 0.2 },
};
const TIMPANI: Timbre = {
  modes: [[1, 1, 1], [1.5, 0.5, 1.8], [2, 0.3, 2.5], [2.5, 0.2, 3]],
  a: 0.003, d: 1.8, ring: true, drop: [1.12, 0.08],
  strike: { f: 200, q: 0.7, dur: 0.05, gain: 0.4 },
};
const ORGAN: Timbre = {
  partials: [1, 0.9, 0.6, 0.5, 0.35, 0.3, 0.15, 0.1],
  a: 0.03, d: 0.05, s: 1, r: 0.08, unison: 6,
  strike: { f: 1500, q: 1, dur: 0.06, gain: 0.12 },
};
const SYNTH_KEYS: Timbre = {
  partials: oddN(9, 0.9),
  a: 0.01, d: 0.3, s: 0.9, r: 0.1,
  lp: [8, 5, 0.4], unison: 12,
};

const TIMBRES: Record<string, Timbre> = {
  "voice:wind": FLUTE,
  "voice:reed": CLARINET,
  "voice:brass": TRUMPET,
  "voice:bow": VIOLIN,
  "voice:pluck": GUITAR,
  "voice:key": PIANO,
  "voice:organ": ORGAN,
  "voice:mallet": MARIMBA,
  "voice:bell": GLOCK,
  "voice:timp": TIMPANI,
  "voice:synth": SYNTH_KEYS,

  曲笛: FLUTE,
  梆笛: { ...FLUTE, partials: [1, 0.5, 0.2, 0.1, 0.05], a: 0.04 },
  簫: { ...FLUTE, partials: [1, 0.12, 0.04], a: 0.12, breath: [0.35, 2], vib: [4.5, 10, 0.4] },
  塤: { partials: [1, 0.03], a: 0.1, d: 0.1, s: 0.9, r: 0.15, lp: [2, 2, 1], breath: [0.1, 2], vib: [4, 6, 0.4] },
  排笛: { partials: [1, 0.1, 0.03], a: 0.08, d: 0.1, s: 0.9, r: 0.14, lp: [3, 2, 0.3], vib: [4.2, 6, 0.5], breath: [0.55, 2] },
  陶笛: { partials: [1, 0.05, 0.015], gain: 1.15, a: 0.05, d: 0.08, s: 0.95, r: 0.12, lp: [2.5, 2, 0.4], vib: [5, 9, 0.35], breath: [0.07, 2.5] },
  長笛: { ...FLUTE, partials: [1, 0.35, 0.12, 0.05, 0.02], a: 0.05, breath: [0.15, 3], vib: [5.5, 16, 0.3] },
  短笛: { ...FLUTE, partials: [1, 0.6, 0.25, 0.1], a: 0.03 },
  單簧管: CLARINET,
  巴烏: { ...CLARINET, partials: oddN(7, 1.4), breath: [0.12, 3], vib: [5, 10, 0.3] },
  葫蘆絲: { ...CLARINET, partials: oddN(9, 1), unison: 8 },
  雙簧管: OBOE,
  英國管: { ...OBOE, lp: [5, 3, 0.3], formants: [[900, 3, 1], [2200, 4, 0.4]] },
  管子: { ...OBOE, unison: 10, a: 0.05 },
  嗩吶: {
    partials: sawN(20, 0.8), gain: 0.9,
    a: 0.02, d: 0.1, s: 0.95, r: 0.08, unison: 12,
    lp: [10, 8, 0.3], vib: [5, 8, 0.15],
    formants: [[1100, 2.5, 1], [2500, 3, 0.8]], fmix: 0.6,
  },
  薩克斯風: {
    partials: sawN(14, 1),
    a: 0.05, d: 0.1, s: 0.95, r: 0.1,
    lp: [4, 2.5, 0.25], vib: [5.5, 14, 0.35], breath: [0.1, 3],
    formants: [[700, 2, 1], [1800, 3, 0.5]], fmix: 0.5,
  },
  低音管: {
    partials: sawN(12, 1.2),
    a: 0.05, d: 0.1, s: 0.95, r: 0.1,
    lp: [3, 2, 0.3],
    formants: [[500, 2, 1], [1200, 3, 0.4]], fmix: 0.6,
  },
  小號: TRUMPET,
  法國號: {
    partials: sawN(14, 1.2),
    a: 0.09, d: 0.12, s: 0.9, r: 0.12,
    lp: [1.2, 3.5, 0.15], vib: [5, 6, 0.5],
    formants: [[500, 1.5, 1]], fmix: 0.5,
  },
  長號: { ...TRUMPET, partials: sawN(16, 1), a: 0.06, lp: [1.5, 5, 0.12] },
  低音號: { ...TRUMPET, partials: sawN(10, 1.3), a: 0.08, lp: [1.2, 3, 0.15], gain: 1.1 },
  笙: {
    partials: sawN(10, 1),
    a: 0.06, d: 0.1, s: 0.95, r: 0.1, unison: 5, breath: [0.06, 3],
    formants: [[900, 3, 1], [1800, 3, 0.6]], fmix: 0.4,
  },

  小提琴: VIOLIN,
  中提琴: { ...VIOLIN, formants: [[250, 4, 0.8], [450, 4, 0.6], [2000, 3, 0.4]] },
  大提琴: {
    ...VIOLIN, lp: [3, 4, 0.2],
    formants: [[200, 3, 0.8], [400, 3, 0.6], [1500, 2, 0.4]],
  },
  低音提琴: {
    ...VIOLIN, lp: [2, 3, 0.2],
    formants: [[200, 3, 0.8], [400, 3, 0.6], [1500, 2, 0.4]],
  },
  二胡: ERHU,
  高胡: { ...ERHU, formants: [[1000, 3, 1], [2000, 4, 0.9], [3200, 3, 0.6]] },
  中胡: { ...ERHU, formants: [[550, 3, 1], [1100, 4, 0.9], [1900, 3, 0.4]] },
  板胡: {
    ...ERHU, partials: sawN(24, 0.6),
    formants: [[1500, 3, 1], [3000, 3, 0.8]], fmix: 0.7,
  },
  革胡: { ...ERHU, formants: [[300, 3, 1], [800, 3, 0.7], [1500, 3, 0.4]], fmix: 0.55 },
  低音革胡: { ...ERHU, formants: [[250, 3, 1], [600, 3, 0.7], [1200, 3, 0.4]], fmix: 0.55 },

  古箏: ZHENG,
  古琴: {
    partials: [1, 0.5, 0.3, 0.15, 0.1, 0.05],
    a: 0.004, d: 2.5, ring: true, lp: [5, 1.8, 0.4],
    strike: { f: 800, q: 0.8, dur: 0.03, gain: 0.2 },
  },
  揚琴: {
    partials: sawN(20, 0.8),
    a: 0.002, d: 1.4, ring: true, unison: 8, lp: [10, 3, 0.25],
    strike: { f: 2500, q: 1, dur: 0.015, gain: 0.3 },
  },
  琵琶: PIPA,
  柳琴: { ...PIPA, d: 0.7, lp: [14, 4, 0.12] },
  中阮: { ...PIPA, d: 1, lp: [8, 2.5, 0.2], formants: [[900, 2, 1]] },
  大阮: { ...PIPA, d: 1.4, lp: [6, 2, 0.25], formants: [[600, 2, 1]] },
  三弦: {
    partials: sawN(14, 1),
    a: 0.002, d: 0.8, ring: true,
    lp: [8, 2.5, 0.2], strike: { f: 600, q: 0.8, dur: 0.03, gain: 0.3 },
    formants: [[1000, 2, 1]], fmix: 0.4,
  },
  月琴: {
    partials: [1, 0.7, 0.5, 0.4, 0.3, 0.2],
    a: 0.002, d: 0.6, ring: true,
    strike: { f: 1200, q: 1, dur: 0.02, gain: 0.3 },
  },
  豎琴: {
    partials: [1, 0.45, 0.2, 0.1, 0.05],
    a: 0.004, d: 2.4, ring: true, lp: [5, 2, 0.5],
    strike: { f: 2000, q: 1, dur: 0.02, gain: 0.1 },
  },
  箜篌: {
    partials: [1, 0.3, 0.12, 0.06, 0.03],
    a: 0.002, d: 2.8, ring: true, dscale: 0.35,
    lp: [7, 1.4, 0.6], strike: { f: 2600, q: 1.2, dur: 0.018, gain: 0.2 },
    formants: [[700, 2, 1]], fmix: 0.2,
  },
  古典吉他: GUITAR,
  大鍵琴: {
    partials: sawN(24, 0.5),
    a: 0.002, d: 0.8, ring: true, lp: [14, 6, 0.4],
    strike: { f: 5000, q: 1, dur: 0.01, gain: 0.25 },
  },
  電吉他: {
    partials: sawN(14, 0.7),
    a: 0.003, d: 2.2, ring: true, unison: 3, lp: [8, 3, 0.8],
    strike: { f: 2500, q: 1, dur: 0.02, gain: 0.15 },
    formants: [[800, 2, 1], [2400, 3, 0.6]], fmix: 0.5,
  },
  電貝斯: {
    partials: [1, 0.7, 0.4, 0.25, 0.15, 0.08],
    a: 0.004, d: 1.6, ring: true, lp: [4, 1.5, 0.3],
    strike: { f: 400, q: 0.8, dur: 0.03, gain: 0.3 },
  },

  鋼琴: PIANO,
  管風琴: ORGAN,
  電子琴: SYNTH_KEYS,
  鋼片琴: {
    modes: [[1, 1, 1], [4, 0.35, 3], [5.9, 0.15, 4]],
    a: 0.002, d: 1.6, ring: true,
  },

  馬林巴木琴: MARIMBA,
  木琴: {
    modes: [[1, 1, 1], [3, 0.55, 3], [6, 0.25, 6]],
    a: 0.002, d: 0.35, ring: true,
    strike: { f: 3000, q: 1, dur: 0.012, gain: 0.35 },
  },
  鐵琴: {
    modes: [[1, 1, 1], [4, 0.3, 2.5], [10, 0.06, 5]],
    a: 0.003, d: 2.5, ring: true,
    strike: { f: 2000, q: 1, dur: 0.012, gain: 0.15 },
  },
  鐘琴: GLOCK,
  管鐘: {
    modes: [[1, 0.9, 1], [2, 0.4, 1.5], [3, 0.6, 2], [4.2, 0.35, 2.5], [5.4, 0.25, 3]],
    a: 0.002, d: 3.5, ring: true,
  },
  定音鼓: TIMPANI,
  編鐘: {
    modes: [[1, 1, 1], [1.19, 0.5, 1.2], [2.4, 0.4, 1.8], [3.9, 0.25, 2.6]],
    a: 0.002, d: 3, ring: true,
  },
  編磬: {
    modes: [[1, 1, 1], [2.7, 0.4, 2], [5.2, 0.2, 3]],
    a: 0.002, d: 1.4, ring: true,
    strike: { f: 4000, q: 1, dur: 0.01, gain: 0.25 },
  },
  雲鑼: {
    modes: [[1, 1, 1], [2.3, 0.5, 1.5], [3.6, 0.3, 2], [5.1, 0.2, 3]],
    a: 0.002, d: 1.8, ring: true,
    strike: { f: 2500, q: 1, dur: 0.012, gain: 0.2 },
  },
  鋼鼓: {
    modes: [[1, 1, 1], [2, 0.5, 1.5], [3, 0.25, 2.2], [4.01, 0.12, 3]],
    a: 0.004, d: 1.1, ring: true,
    strike: { f: 2000, q: 1, dur: 0.012, gain: 0.15 },
  },
  甘美朗: {
    modes: [[1, 1, 1], [1.012, 0.9, 1], [2.04, 0.5, 1.2], [3.1, 0.25, 2]],
    a: 0.003, d: 2, ring: true,
  },
};

const waveCache = new WeakMap<BaseAudioContext, WeakMap<Timbre, PeriodicWave>>();

function waveFor(c: BaseAudioContext, tb: Timbre): PeriodicWave {
  let byTimbre = waveCache.get(c);
  if (!byTimbre) {
    byTimbre = new WeakMap();
    waveCache.set(c, byTimbre);
  }
  let w = byTimbre.get(tb);
  if (!w) {
    const parts = tb.partials ?? [1];
    const real = new Float32Array(parts.length + 1);
    const imag = new Float32Array(parts.length + 1);
    parts.forEach((p, i) => {
      imag[i + 1] = p;
    });
    w = c.createPeriodicWave(real, imag);
    byTimbre.set(tb, w);
  }
  return w;
}

function playTimbre(
  c: BaseAudioContext,
  dest: AudioNode,
  tb: Timbre,
  f: number,
  t: number,
  dur: number,
  vel: number,
) {
  const a = tb.a;
  const r = tb.r ?? 0.15;
  const peak = 0.22 * vel * (tb.gain ?? 1);
  const env = c.createGain();
  env.connect(dest);

  const sustained = tb.s !== undefined;
  const hold = Math.max(dur, a + 0.04);
  const decayLen = Math.min(4.5, (tb.d ?? 1) * (261.6 / Math.max(40, f)) ** (tb.dscale ?? 0.5));
  let end: number;
  let relStart = t + hold;

  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(peak, t + a);
  if (sustained) {
    const settle = Math.max(0.0002, peak * (tb.s ?? 1));
    const settleAt = t + a + (tb.d ?? 0.1);
    env.gain.exponentialRampToValueAtTime(settle, settleAt);
    relStart = Math.max(settleAt, t + hold);
    env.gain.setValueAtTime(settle, relStart);
    env.gain.exponentialRampToValueAtTime(0.0001, relStart + r);
    end = relStart + r;
  } else {
    const tail = t + a + decayLen;
    const noteLen = Math.max(dur, a + 0.02);
    if (tb.ring || noteLen >= a + decayLen) {
      env.gain.exponentialRampToValueAtTime(0.0001, tail);
      end = tail;
    } else {
      const frac = (noteLen - a) / decayLen;
      const atRelease = Math.max(0.0002, peak * (0.0001 / peak) ** frac);
      env.gain.exponentialRampToValueAtTime(atRelease, t + noteLen);
      env.gain.exponentialRampToValueAtTime(0.0001, t + noteLen + r);
      end = t + noteLen + r;
    }
  }
  const stopAt = end + 0.05;

  const pre = c.createGain();
  let tail: AudioNode = pre;
  if (tb.lp) {
    const [x0, x1, secs] = tb.lp;
    const bright = 0.6 + 0.4 * vel;
    const lpf = c.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.Q.value = tb.q ?? 0.7;
    lpf.frequency.setValueAtTime(clampHz(f * x0 * bright), t);
    lpf.frequency.exponentialRampToValueAtTime(clampHz(f * x1 * bright), t + secs);
    pre.connect(lpf);
    tail = lpf;
  }
  if (tb.formants && tb.formants.length > 0) {
    const fm = tb.fmix ?? 0.5;
    const dry = c.createGain();
    dry.gain.value = 1 - fm;
    tail.connect(dry);
    dry.connect(env);
    for (const [ff, fq, fg] of tb.formants) {
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = ff;
      bp.Q.value = fq;
      const fgn = c.createGain();
      fgn.gain.value = fm * fg * 2.5;
      tail.connect(bp);
      bp.connect(fgn);
      fgn.connect(env);
    }
  } else {
    tail.connect(env);
  }

  const harmonicOscs: OscillatorNode[] = [];
  const setFreq = (o: OscillatorNode, freq: number) => {
    if (tb.drop) {
      o.frequency.setValueAtTime(freq * tb.drop[0], t);
      o.frequency.exponentialRampToValueAtTime(freq, t + tb.drop[1]);
    } else {
      o.frequency.setValueAtTime(freq, t);
    }
  };

  if (tb.partials) {
    const wave = waveFor(c, tb);
    const detunes = tb.unison ? [-tb.unison, tb.unison] : [0];
    for (const cents of detunes) {
      const o = c.createOscillator();
      o.setPeriodicWave(wave);
      setFreq(o, f);
      o.detune.value = cents;
      const og = c.createGain();
      og.gain.value = 1 / detunes.length;
      o.connect(og);
      og.connect(pre);
      o.start(t);
      o.stop(stopAt);
      harmonicOscs.push(o);
    }
  }

  if (tb.modes) {
    const sum = tb.modes.reduce((s, m) => s + m[1], 0);
    for (const [ratio, mg, decayMul] of tb.modes) {
      const freq = f * ratio;
      if (freq > 16000) continue;
      const o = c.createOscillator();
      o.type = "sine";
      setFreq(o, freq);
      const og = c.createGain();
      const level = (mg / sum) * 1.4;
      og.gain.setValueAtTime(level, t);
      og.gain.exponentialRampToValueAtTime(0.0005, t + (a + decayLen) / decayMul);
      o.connect(og);
      og.connect(pre);
      o.start(t);
      o.stop(stopAt);
    }
  }

  if (tb.vib && harmonicOscs.length > 0) {
    const [rate, cents, delay] = tb.vib;
    const lfo = c.createOscillator();
    const depth = c.createGain();
    lfo.frequency.value = rate;
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + delay);
    depth.gain.linearRampToValueAtTime(cents, t + delay + 0.25);
    lfo.connect(depth);
    for (const o of harmonicOscs) depth.connect(o.detune);
    lfo.start(t);
    lfo.stop(stopAt);
  }

  if (tb.breath && sustained) {
    const [bg, bm] = tb.breath;
    const ns = c.createBufferSource();
    ns.buffer = noiseBuffer(c);
    ns.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = clampHz(f * bm);
    bp.Q.value = 1.2;
    const bgn = c.createGain();
    const level = peak * bg;
    bgn.gain.setValueAtTime(0.0001, t);
    bgn.gain.linearRampToValueAtTime(level, t + a);
    bgn.gain.setValueAtTime(level, relStart);
    bgn.gain.exponentialRampToValueAtTime(0.0001, relStart + r);
    ns.connect(bp);
    bp.connect(bgn);
    bgn.connect(dest);
    ns.start(t, Math.random());
    ns.stop(stopAt);
  }

  if (tb.strike) {
    const s = tb.strike;
    const ns = c.createBufferSource();
    ns.buffer = noiseBuffer(c);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = s.f;
    bp.Q.value = s.q ?? 1;
    const sg = c.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(s.gain * vel, t + 0.002);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);
    ns.connect(bp);
    bp.connect(sg);
    sg.connect(dest);
    ns.start(t, Math.random());
    ns.stop(t + s.dur + 0.02);
  }
}

export function playNote(
  c: BaseAudioContext,
  dest: AudioNode,
  inst: Instrument,
  midi: number,
  t: number,
  dur: number,
  vel: number,
) {
  const shifted = midi + (inst.shift ?? 0);
  if (inst.voice === "perc") {
    playPerc(c, dest, inst.perc ?? "wood", t, vel, 2 ** ((midi - 60) / 36));
    return;
  }
  const timbre = TIMBRES[inst.id] ?? TIMBRES[`voice:${inst.voice}`];
  if (timbre) {
    playTimbre(c, dest, timbre, 440 * 2 ** ((shifted - 69) / 12), t, dur, vel);
    return;
  }
  const v = VOICES[inst.voice] ?? VOICES.pluck;
  const f = 440 * 2 ** ((shifted - 69) / 12);
  const g = c.createGain();
  const peak = 0.2 * vel;
  const sustained = v.decay === undefined;
  const rel = v.r ?? 0.1;
  const end = sustained ? t + Math.max(dur, v.a + 0.05) : t + v.decay!;

  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + v.a);
  if (sustained) {
    g.gain.setValueAtTime(peak, Math.max(t + v.a, t + dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  const stopAt = (sustained ? t + dur + rel : end) + 0.05;

  let head: AudioNode = g;
  if (v.lp) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.min(v.lp + f * 2, 12000);
    lp.connect(g);
    head = lp;
  }
  g.connect(dest);

  const mkOsc = (type: OscillatorType, freq: number, gain: number) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (v.drop) o.frequency.exponentialRampToValueAtTime(freq * v.drop, t + 0.25);
    if (v.vib) {
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.value = v.vib;
      lfo.connect(lg);
      lg.connect(o.detune);
      lfo.start(t);
      lfo.stop(stopAt);
    }
    const og = c.createGain();
    og.gain.value = gain;
    o.connect(og);
    og.connect(head);
    o.start(t);
    o.stop(stopAt);
  };

  mkOsc(v.wave, f, 1);
  if (v.wave2) mkOsc(v.wave2, f * (v.ratio2 ?? 2), v.mix2 ?? 0.3);
}
