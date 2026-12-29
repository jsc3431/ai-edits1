import { getAudio } from "./audio";

export interface EditParams {
  start: number;
  end: number;
  highpass: number;
  gate: number;
  bass: number;
  treble: number;
  gain: number;
  speed: number;
  fade: number;
  normalize: boolean;
}

export const DEFAULT_EDIT = (duration: number): EditParams => ({
  start: 0,
  end: duration,
  highpass: 0,
  gate: 0,
  bass: 0,
  treble: 0,
  gain: 1,
  speed: 1,
  fade: 0.02,
  normalize: true,
});

export async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const data = await blob.arrayBuffer();
  return getAudio().decodeAudioData(data);
}

function sliceBuffer(src: AudioBuffer, start: number, end: number): AudioBuffer {
  const sr = src.sampleRate;
  const from = Math.max(0, Math.min(src.length - 1, Math.floor(start * sr)));
  const to = Math.max(from + 1, Math.min(src.length, Math.floor(end * sr)));
  const out = new AudioBuffer({ length: to - from, numberOfChannels: src.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    out.copyToChannel(src.getChannelData(ch).subarray(from, to), ch);
  }
  return out;
}

// 以 20ms 為單位量音量，低於門檻的部分平滑地壓低，用來去除說話停頓時的底噪
function applyGate(buf: AudioBuffer, threshold: number) {
  if (threshold <= 0) return;
  const win = Math.max(1, Math.floor(buf.sampleRate * 0.02));
  const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const blocks = Math.ceil(buf.length / win);
  const env = new Float32Array(blocks);
  for (let b = 0; b < blocks; b++) {
    let sum = 0;
    let n = 0;
    const from = b * win;
    const to = Math.min(buf.length, from + win);
    for (const data of chans) {
      for (let i = from; i < to; i++) {
        sum += data[i] * data[i];
        n++;
      }
    }
    env[b] = Math.sqrt(sum / Math.max(1, n));
  }
  let g = 1;
  for (let b = 0; b < blocks; b++) {
    const target = env[b] < threshold ? 0.04 : 1;
    const from = b * win;
    const to = Math.min(buf.length, from + win);
    for (let i = from; i < to; i++) {
      g += (target - g) * (target < g ? 0.004 : 0.02);
      for (const data of chans) data[i] *= g;
    }
  }
}

function normalizeBuffer(buf: AudioBuffer, peak = 0.92) {
  let max = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
  }
  if (max < 0.0001) return;
  const k = peak / max;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] *= k;
  }
}

export async function renderEdit(source: AudioBuffer, p: EditParams): Promise<AudioBuffer> {
  const end = Math.max(p.start + 0.05, Math.min(source.duration, p.end));
  const cut = sliceBuffer(source, p.start, end);
  applyGate(cut, p.gate);

  const speed = Math.max(0.5, Math.min(2, p.speed));
  const outLen = Math.max(1, Math.ceil(cut.length / speed));
  const ctx = new OfflineAudioContext(cut.numberOfChannels, outLen, cut.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = cut;
  src.playbackRate.value = speed;

  let node: AudioNode = src;
  if (p.highpass > 20) {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = p.highpass;
    node.connect(hp);
    node = hp;
  }
  if (p.bass !== 0) {
    const low = ctx.createBiquadFilter();
    low.type = "lowshelf";
    low.frequency.value = 220;
    low.gain.value = p.bass;
    node.connect(low);
    node = low;
  }
  if (p.treble !== 0) {
    const high = ctx.createBiquadFilter();
    high.type = "highshelf";
    high.frequency.value = 3500;
    high.gain.value = p.treble;
    node.connect(high);
    node = high;
  }
  const out = ctx.createGain();
  const total = outLen / cut.sampleRate;
  const fade = Math.min(p.fade, total / 2);
  out.gain.setValueAtTime(fade > 0 ? 0 : p.gain, 0);
  if (fade > 0) {
    out.gain.linearRampToValueAtTime(p.gain, fade);
    out.gain.setValueAtTime(p.gain, Math.max(fade, total - fade));
    out.gain.linearRampToValueAtTime(0, total);
  }
  node.connect(out);
  out.connect(ctx.destination);
  src.start(0);

  const rendered = await ctx.startRendering();
  if (p.normalize) normalizeBuffer(rendered);
  return rendered;
}

export function computePeaks(buf: AudioBuffer, count: number): number[] {
  const data = buf.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / count));
  const peaks: number[] = [];
  for (let i = 0; i < count; i++) {
    let max = 0;
    const from = i * step;
    const to = Math.min(data.length, from + step);
    for (let j = from; j < to; j++) max = Math.max(max, Math.abs(data[j]));
    peaks.push(max);
  }
  const top = Math.max(0.0001, ...peaks);
  return peaks.map((v) => v / top);
}

export function bufferToWav(buf: AudioBuffer): Blob {
  const ch = Math.min(2, buf.numberOfChannels);
  const len = buf.length;
  const view = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const text = (o: number, s: string) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + len * ch * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, ch, true);
  view.setUint32(24, buf.sampleRate, true);
  view.setUint32(28, buf.sampleRate * ch * 2, true);
  view.setUint16(32, ch * 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, len * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([view], { type: "audio/wav" });
}

export function audioExt(mime: string): string {
  if (mime.includes("mp4") || mime.includes("aac")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("mpeg")) return "mp3";
  return "webm";
}

export function playBuffer(buf: AudioBuffer, onEnd?: () => void): () => void {
  const c = getAudio();
  void c.resume();
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  src.onended = () => onEnd?.();
  src.start(c.currentTime + 0.02);
  return () => {
    src.onended = null;
    try {
      src.stop();
    } catch {
      /* already stopped */
    }
  };
}
