import { playLayer, type LayerSpec } from "./synth";

interface Step {
  at: number;
  spec: LayerSpec;
  pitch?: number;
}

export interface SfxDef {
  id: string;
  name: string;
  cat: string;
  steps: Step[];
}

const tone = (f0: number, f1: number, dur: number, type: OscillatorType, vol: number): LayerSpec => ({
  tone: [f0, f1, dur, type],
  vol,
});

const rep = (n: number, gap: number, make: (i: number) => LayerSpec, start = 0): Step[] =>
  Array.from({ length: n }, (_, i) => ({ at: start + i * gap, spec: make(i) }));

export const SFX_LIST: SfxDef[] = [
  { id: "laugh", name: "笑聲", cat: "人聲", steps: rep(4, 0.16, (i) => tone(420 - i * 30, 300 - i * 20, 0.13, "sawtooth", 0.25)) },
  { id: "cheer", name: "歡呼", cat: "人聲", steps: [{ at: 0, spec: { noise: { f: 800, f2: 2200, type: "bandpass", q: 0.8, dur: 1.2, atk: 0.4 }, vol: 0.8 } }] },
  { id: "applause", name: "掌聲", cat: "人聲", steps: rep(40, 0.05, () => ({ noise: { f: 2200, type: "bandpass", q: 0.8, dur: 0.05 }, vol: 0.5 })) },
  { id: "hum", name: "哼唱", cat: "人聲", steps: [{ at: 0, spec: tone(220, 230, 0.9, "triangle", 0.35) }] },
  { id: "bird", name: "鳥鳴", cat: "動物", steps: rep(5, 0.14, (i) => tone(2400 + i * 200, 3600 - i * 150, 0.1, "sine", 0.25)) },
  { id: "cat", name: "貓叫", cat: "動物", steps: [{ at: 0, spec: tone(600, 950, 0.25, "sawtooth", 0.2) }, { at: 0.25, spec: tone(950, 450, 0.4, "sawtooth", 0.2) }] },
  { id: "dog", name: "狗吠", cat: "動物", steps: rep(2, 0.28, () => tone(420, 220, 0.16, "sawtooth", 0.35)) },
  { id: "frog", name: "蛙鳴", cat: "動物", steps: rep(5, 0.09, () => tone(260, 240, 0.07, "square", 0.22)) },
  { id: "cricket", name: "蟲鳴", cat: "動物", steps: rep(8, 0.07, () => tone(4300, 4300, 0.04, "sine", 0.15)) },
  { id: "rain", name: "雨聲", cat: "自然", steps: [{ at: 0, spec: { noise: { f: 4500, type: "highpass", dur: 2.4, atk: 0.3 }, vol: 0.35 } }] },
  { id: "thunder", name: "雷聲", cat: "自然", steps: [{ at: 0, spec: { noise: { f: 220, f2: 60, type: "lowpass", dur: 2.2, atk: 0.1 }, vol: 1 } }] },
  { id: "wave", name: "海浪", cat: "自然", steps: [{ at: 0, spec: { noise: { f: 400, f2: 1400, type: "bandpass", q: 0.6, dur: 2.4, atk: 1.2 }, vol: 0.7 } }] },
  { id: "wind", name: "風聲", cat: "自然", steps: [{ at: 0, spec: { noise: { f: 500, f2: 1800, type: "bandpass", q: 3, dur: 2, atk: 0.8 }, vol: 0.6 } }] },
  { id: "doorbell", name: "門鈴", cat: "情境", steps: [{ at: 0, spec: tone(880, 880, 0.7, "sine", 0.35) }, { at: 0.4, spec: tone(660, 660, 0.9, "sine", 0.35) }] },
  { id: "clock", name: "時鐘滴答", cat: "情境", steps: rep(4, 0.5, (i) => tone(i % 2 ? 1500 : 1900, 1300, 0.04, "square", 0.25)) },
  { id: "footstep", name: "腳步", cat: "情境", steps: rep(4, 0.4, () => tone(90, 50, 0.12, "sine", 0.9)) },
  { id: "horn", name: "汽笛", cat: "情境", steps: [{ at: 0, spec: tone(220, 220, 1.2, "sawtooth", 0.3) }, { at: 0, spec: tone(277, 277, 1.2, "sawtooth", 0.25) }] },
  { id: "phone", name: "電話鈴聲", cat: "生活", steps: rep(8, 0.08, (i) => tone(i % 2 ? 1400 : 1000, 1400, 0.07, "square", 0.18)) },
  { id: "heartbeat", name: "心跳", cat: "生活", steps: rep(4, 0.8, () => tone(70, 45, 0.14, "sine", 1)).flatMap((s) => [s, { at: s.at + 0.22, spec: tone(65, 42, 0.12, "sine", 0.7) }]) },
  { id: "knock", name: "敲門", cat: "生活", steps: rep(3, 0.2, () => tone(180, 120, 0.07, "triangle", 0.8)) },
  { id: "baby", name: "嬰兒笑", cat: "人聲", steps: rep(3, 0.2, (i) => tone(700 + i * 60, 900, 0.15, "triangle", 0.25)) },
  { id: "sigh", name: "嘆息", cat: "人聲", steps: [{ at: 0, spec: { noise: { f: 1200, f2: 400, type: "bandpass", q: 0.6, dur: 1, atk: 0.3 }, vol: 0.5 } }] },
  { id: "whistle", name: "口哨", cat: "人聲", steps: [{ at: 0, spec: tone(1800, 2600, 0.5, "sine", 0.25) }, { at: 0.5, spec: tone(2600, 1900, 0.4, "sine", 0.25) }] },
  { id: "crowd", name: "人群吵雜", cat: "人聲", steps: [{ at: 0, spec: { noise: { f: 700, f2: 1100, type: "bandpass", q: 0.5, dur: 2.4, atk: 0.8 }, vol: 0.6 } }] },
  { id: "rooster", name: "公雞啼", cat: "動物", steps: [{ at: 0, spec: tone(500, 900, 0.2, "sawtooth", 0.2) }, { at: 0.22, spec: tone(900, 650, 0.2, "sawtooth", 0.2) }, { at: 0.45, spec: tone(650, 380, 0.5, "sawtooth", 0.2) }] },
  { id: "cow", name: "牛叫", cat: "動物", steps: [{ at: 0, spec: tone(120, 90, 0.9, "sawtooth", 0.3) }] },
  { id: "owl", name: "貓頭鷹", cat: "動物", steps: [{ at: 0, spec: tone(420, 380, 0.4, "sine", 0.3) }, { at: 0.6, spec: tone(380, 320, 0.6, "sine", 0.3) }] },
  { id: "cicada", name: "蟬鳴", cat: "動物", steps: [{ at: 0, spec: { noise: { f: 5500, type: "bandpass", q: 4, dur: 2, atk: 0.4 }, vol: 0.3 } }] },
  { id: "duck", name: "鴨叫", cat: "動物", steps: rep(3, 0.18, () => tone(450, 320, 0.12, "square", 0.18)) },
  { id: "forest", name: "森林", cat: "場所", steps: [...rep(3, 0.5, (i) => tone(2800 + i * 300, 3400, 0.12, "sine", 0.18)), { at: 0, spec: { noise: { f: 600, f2: 900, type: "bandpass", q: 2, dur: 2, atk: 0.8 }, vol: 0.25 } }] },
  { id: "market", name: "市集", cat: "場所", steps: [{ at: 0, spec: { noise: { f: 1000, f2: 1600, type: "bandpass", q: 0.5, dur: 2.2, atk: 0.6 }, vol: 0.55 } }, { at: 0.8, spec: tone(1000, 1000, 0.4, "triangle", 0.2) }] },
  { id: "temple", name: "寺廟鐘聲", cat: "場所", steps: [{ at: 0, spec: { tone: [260, 255, 2.2, "sine"], vol: 0.45 } }, { at: 0, spec: { tone: [716, 712, 1.6, "sine"], vol: 0.2 } }] },
  { id: "school", name: "學校鐘聲", cat: "場所", steps: rep(6, 0.12, (i) => tone(i % 2 ? 1500 : 1900, 1700, 0.1, "square", 0.2)) },
  { id: "station", name: "車站廣播", cat: "場所", steps: [{ at: 0, spec: tone(880, 880, 0.3, "sine", 0.3) }, { at: 0.35, spec: tone(660, 660, 0.3, "sine", 0.3) }, { at: 0.7, spec: tone(784, 784, 0.5, "sine", 0.3) }] },
  { id: "cafe", name: "咖啡廳", cat: "場所", steps: [{ at: 0, spec: { noise: { f: 800, f2: 1200, type: "bandpass", q: 0.5, dur: 2, atk: 0.6 }, vol: 0.4 } }, { at: 1.2, spec: tone(2400, 2400, 0.3, "sine", 0.2) }] },
  { id: "clink", name: "碰杯", cat: "情境", steps: [{ at: 0, spec: tone(2800, 2750, 0.5, "sine", 0.3) }, { at: 0.02, spec: tone(3300, 3250, 0.4, "sine", 0.2) }] },
  { id: "camera", name: "快門", cat: "情境", steps: [{ at: 0, spec: { noise: { f: 3000, type: "bandpass", q: 1, dur: 0.05 }, vol: 0.5 } }, { at: 0.08, spec: { noise: { f: 2000, type: "bandpass", q: 1, dur: 0.06 }, vol: 0.4 } }] },
  { id: "firework", name: "煙火", cat: "情境", steps: [{ at: 0, spec: tone(400, 2400, 0.5, "sine", 0.2) }, { at: 0.55, spec: { noise: { f: 3000, f2: 500, type: "bandpass", q: 0.6, dur: 1.2 }, vol: 0.7 } }] },
  { id: "magic", name: "魔法閃光", cat: "情境", steps: rep(6, 0.07, (i) => tone(1200 + i * 350, 1500 + i * 350, 0.25, "sine", 0.2)) },
  { id: "suspense", name: "懸疑低鳴", cat: "情境", steps: [{ at: 0, spec: tone(80, 70, 2, "sawtooth", 0.2) }] },
  { id: "car", name: "汽車駛過", cat: "車輛", steps: [{ at: 0, spec: { noise: { f: 300, f2: 900, type: "bandpass", q: 0.8, dur: 1.6, atk: 0.7 }, vol: 0.5 } }, { at: 0, spec: tone(90, 140, 1.4, "sawtooth", 0.12) }] },
  { id: "carhorn", name: "汽車喇叭", cat: "車輛", steps: [{ at: 0, spec: tone(420, 420, 0.5, "square", 0.18) }, { at: 0, spec: tone(530, 530, 0.5, "square", 0.15) }] },
  { id: "motor", name: "機車引擎", cat: "車輛", steps: rep(10, 0.06, (i) => tone(110 + i * 12, 140 + i * 12, 0.07, "sawtooth", 0.2)) },
  { id: "train", name: "火車行進", cat: "車輛", steps: rep(8, 0.22, (i) => tone(i % 2 ? 100 : 80, 60, 0.12, "triangle", 0.7)) },
  { id: "trainhorn", name: "火車汽笛", cat: "車輛", steps: [{ at: 0, spec: tone(330, 330, 1.4, "sawtooth", 0.2) }, { at: 0, spec: tone(392, 392, 1.4, "sawtooth", 0.18) }] },
  { id: "plane", name: "飛機掠過", cat: "車輛", steps: [{ at: 0, spec: { noise: { f: 400, f2: 2200, type: "bandpass", q: 0.7, dur: 2.4, atk: 1.2 }, vol: 0.6 } }] },
  { id: "ship", name: "輪船鳴笛", cat: "車輛", steps: [{ at: 0, spec: tone(130, 130, 1.8, "sawtooth", 0.3) }] },
  { id: "bike", name: "腳踏車鈴", cat: "車輛", steps: rep(2, 0.15, () => tone(3000, 3000, 0.4, "sine", 0.25)) },
  { id: "siren", name: "警笛", cat: "車輛", steps: rep(4, 0.4, (i) => tone(i % 2 ? 1000 : 700, i % 2 ? 700 : 1000, 0.4, "sine", 0.25)) },
  { id: "drizzle", name: "細雨", cat: "風雨", steps: [{ at: 0, spec: { noise: { f: 6000, type: "highpass", dur: 2.4, atk: 0.5 }, vol: 0.2 } }] },
  { id: "storm", name: "暴雨", cat: "風雨", steps: [{ at: 0, spec: { noise: { f: 3000, type: "highpass", dur: 2.4, atk: 0.2 }, vol: 0.6 } }] },
  { id: "gale", name: "強風呼嘯", cat: "風雨", steps: [{ at: 0, spec: { noise: { f: 300, f2: 2400, type: "bandpass", q: 4, dur: 2.4, atk: 1 }, vol: 0.6 } }] },
  { id: "dripping", name: "屋簷滴水", cat: "風雨", steps: rep(5, 0.35, (i) => tone(1800 - i * 80, 900, 0.06, "sine", 0.25)) },
  { id: "puddle", name: "踏水窪", cat: "風雨", steps: rep(3, 0.3, () => ({ noise: { f: 900, f2: 300, type: "lowpass", dur: 0.18 }, vol: 0.5 })) },
  { id: "lightning", name: "閃電劈啪", cat: "雷電", steps: [{ at: 0, spec: { noise: { f: 6000, f2: 1200, type: "highpass", dur: 0.25 }, vol: 0.9 } }, { at: 0.3, spec: { noise: { f: 200, f2: 50, type: "lowpass", dur: 2, atk: 0.15 }, vol: 1 } }] },
  { id: "thunderfar", name: "遠雷", cat: "雷電", steps: [{ at: 0, spec: { noise: { f: 160, f2: 50, type: "lowpass", dur: 2.4, atk: 0.5 }, vol: 0.8 } }] },
  { id: "thunderclap", name: "炸雷", cat: "雷電", steps: [{ at: 0, spec: { noise: { f: 1500, f2: 80, type: "lowpass", dur: 1.6, atk: 0.01 }, vol: 1 } }] },
  { id: "static", name: "靜電嗶剝", cat: "雷電", steps: rep(14, 0.05, () => ({ noise: { f: 5000, type: "highpass", dur: 0.02 }, vol: 0.5 })) },
];

export const SFX_CATS = ["人聲", "動物", "場所", "情境", "自然", "車輛", "風雨", "雷電", "生活"];

export const SFX_MAP = new Map(SFX_LIST.map((s) => [s.id, s]));

const recordings = new Map<string, { name: string; cat: string; buffer: AudioBuffer }>();

export function registerRecording(id: string, name: string, cat: string, buffer: AudioBuffer) {
  recordings.set(id, { name, cat, buffer });
}
export function listRecordings() {
  return Array.from(recordings.entries()).map(([id, r]) => ({ id, name: r.name, cat: r.cat }));
}
export function removeRecording(id: string) {
  recordings.delete(id);
}

export function sfxName(id: string): string {
  return SFX_MAP.get(id)?.name ?? recordings.get(id)?.name ?? id;
}

export function playSfx(c: BaseAudioContext, dest: AudioNode, id: string, t: number) {
  const def = SFX_MAP.get(id);
  if (def) {
    for (const s of def.steps) playLayer(c, dest, t + s.at, s.spec, 1, s.pitch ?? 1);
    return;
  }
  const rec = recordings.get(id);
  if (rec) {
    const src = c.createBufferSource();
    src.buffer = rec.buffer;
    src.connect(dest);
    src.start(t);
  }
}
