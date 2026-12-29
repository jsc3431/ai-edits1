import { INSTRUMENT_MAP } from "./catalog";
import { beatSeconds, buildSchedule, computeRoute, routePosToGrid, type Schedule } from "./notation";
import { playSfx } from "./sfx";
import { getAudio, playNote, playPerc } from "./synth";
import type { Project } from "./types";

export { getAudio };

function makeBus(c: BaseAudioContext, field: Project["field"]) {
  const master = c.createGain();
  const t0 = c.currentTime;
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.linearRampToValueAtTime(0.0001, t0 + 0.5);
  master.gain.linearRampToValueAtTime(0.5, t0 + 1.0);
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -24;
  comp.knee.value = 24;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.2;
  const soften = c.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 7500;
  master.connect(soften);
  let tail: AudioNode = soften;
  if (field.mode === "bass") {
    const shelf = c.createBiquadFilter();
    shelf.type = "lowshelf";
    shelf.frequency.value = 160;
    shelf.gain.value = 9;
    master.connect(shelf);
    tail = shelf;
  }
  tail.connect(comp);
  comp.connect(c.destination);

  const parts = new Map<string, GainNode>();
  const part = (name: string): AudioNode => {
    const existing = parts.get(name);
    if (existing) return existing;
    const input = c.createGain();
    const pan = field.mode === "mono" ? 0 : (field.pan[name] ?? 0);
    if (field.mode === "3d" || field.mode === "binaural") {
      const pn = c.createPanner();
      pn.panningModel = "HRTF";
      pn.positionX.value = pan * 3;
      pn.positionY.value = field.mode === "3d" ? (name === "res" || name === "trans" ? -0.8 : name === "upper" ? 1 : 0) : 0;
      pn.positionZ.value = field.mode === "3d" ? -1.5 - Math.abs(pan) : -1.2;
      input.connect(pn);
      pn.connect(master);
    } else {
      const sp = c.createStereoPanner();
      sp.pan.value = Math.max(-1, Math.min(1, pan));
      input.connect(sp);
      sp.connect(master);
      if (field.mode === "surround" || field.mode === "virtual") {
        const d = c.createDelay(0.1);
        d.delayTime.value = field.mode === "surround" ? 0.022 : 0.012;
        const sg = c.createGain();
        sg.gain.value = 0.32;
        const sp2 = c.createStereoPanner();
        sp2.pan.value = -Math.max(-1, Math.min(1, pan)) || 0.6;
        input.connect(d);
        d.connect(sg);
        sg.connect(sp2);
        sp2.connect(master);
      }
    }
    parts.set(name, input);
    return input;
  };
  return { master, part };
}

export interface PlayOptions {
  route?: number[];
  metronome?: boolean;
  mute?: string[];
}

interface TimedEvent {
  t: number;
  run: (at: number) => void;
}

function buildEvents(
  c: BaseAudioContext,
  p: Project,
  sched: Schedule,
  bus: ReturnType<typeof makeBus>,
  mute: string[],
): TimedEvent[] {
  const bs = beatSeconds(p);
  const events: TimedEvent[] = [];
  for (const n of sched.notes) {
    if (mute.includes(n.part)) continue;
    const inst = INSTRUMENT_MAP.get(n.inst) ?? INSTRUMENT_MAP.get("鋼琴")!;
    events.push({ t: n.t, run: (at) => playNote(c, bus.part(n.part), inst, n.midi, at, n.dur * bs, n.vel) });
  }
  for (const h of sched.hits) {
    events.push({ t: h.t, run: (at) => playPerc(c, bus.part("rhythm"), h.perc, at, h.vel * 0.55) });
  }
  for (const s of sched.sfx) {
    events.push({ t: s.t, run: (at) => playSfx(c, bus.part("sfx"), s.id, at) });
  }
  events.sort((a, b) => a.t - b.t);
  return events;
}

function scheduleAll(c: BaseAudioContext, p: Project, sched: Schedule, startAt: number, mute: string[]) {
  const bus = makeBus(c, p.field);
  const bs = beatSeconds(p);
  for (const ev of buildEvents(c, p, sched, bus, mute)) ev.run(startAt + ev.t * bs);
  return bus;
}

export interface Playback {
  stop: () => void;
  pos: () => number;
  gridPos: () => number;
  done: Promise<void>;
  route: number[];
}

export function startPlayback(p: Project, opts: PlayOptions = {}): Playback {
  const c = getAudio();
  const route = opts.route ?? computeRoute(p);
  const sched = buildSchedule(p, route, { metronome: opts.metronome });
  const startAt = c.currentTime + 0.9;
  const bus = makeBus(c, p.field);
  const bs = beatSeconds(p);
  const events = buildEvents(c, p, sched, bus, opts.mute ?? []);
  let next = 0;
  let stopped = false;
  const LOOKAHEAD = 2.5;
  const pump = () => {
    if (stopped) return;
    const horizon = c.currentTime + LOOKAHEAD;
    while (next < events.length && startAt + events[next].t * bs < horizon) {
      const ev = events[next++];
      ev.run(startAt + ev.t * bs);
    }
  };
  pump();
  const pumpTimer = window.setInterval(pump, 200);
  let resolve: () => void = () => {};
  const done = new Promise<void>((r) => (resolve = r));
  const endTimer = window.setTimeout(
    () => {
      stopped = true;
      window.clearInterval(pumpTimer);
      resolve();
    },
    (sched.total * bs + 1.2) * 1000,
  );
  const pos = () => Math.max(0, (c.currentTime - startAt) / bs);
  return {
    route,
    pos,
    gridPos: () => routePosToGrid(p, route, sched, Math.min(pos(), sched.total - 0.001)),
    done,
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(endTimer);
      window.clearInterval(pumpTimer);
      bus.master.gain.cancelScheduledValues(c.currentTime);
      bus.master.gain.setTargetAtTime(0, c.currentTime, 0.03);
      resolve();
    },
  };
}

export function playbackDurationSeconds(p: Project, route: number[]): number {
  return buildSchedule(p, route).total * beatSeconds(p);
}

function encodeWav(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels;
  const len = buf.length;
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const w = (o: number, s: string) => [...s].forEach((x, i) => out.setUint8(o + i, x.charCodeAt(0)));
  w(0, "RIFF");
  out.setUint32(4, 36 + len * ch * 2, true);
  w(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true);
  out.setUint32(28, buf.sampleRate * ch * 2, true);
  out.setUint16(32, ch * 2, true);
  out.setUint16(34, 16, true);
  w(36, "data");
  out.setUint32(40, len * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, i) => buf.getChannelData(i));
  let o = 44;
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < ch; k++) {
      const s = Math.max(-1, Math.min(1, chans[k][i]));
      out.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

async function encodeMp3(buf: AudioBuffer, onProgress?: (ratio: number) => void): Promise<Blob> {
  const mod = await import("@breezystack/lamejs");
  const Mp3Encoder = (mod as { Mp3Encoder: new (c: number, r: number, k: number) => { encodeBuffer: (l: Int16Array, r?: Int16Array) => Int8Array; flush: () => Int8Array } }).Mp3Encoder;
  const toInt16 = (f: Float32Array) => {
    const o = new Int16Array(f.length);
    for (let i = 0; i < f.length; i++) {
      const s = Math.max(-1, Math.min(1, f[i]));
      o[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return o;
  };
  const left = toInt16(buf.getChannelData(0));
  const right = toInt16(buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0));
  const enc = new Mp3Encoder(2, buf.sampleRate, 96);
  const chunks: Uint8Array[] = [];
  let frames = 0;
  for (let i = 0; i < left.length; i += 1152) {
    const part = enc.encodeBuffer(left.subarray(i, i + 1152), right.subarray(i, i + 1152));
    if (part.length) chunks.push(new Uint8Array(part));
    frames++;
    if (frames % 150 === 0) {
      onProgress?.(i / left.length);
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }
  }
  const end = enc.flush();
  if (end.length) chunks.push(new Uint8Array(end));
  return new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
}

export async function exportAudio(
  p: Project,
  route?: number[],
  onStage?: (stage: "render" | "encode", ratio?: number) => void,
): Promise<{ blob: Blob; ext: "mp3" | "wav" }> {
  const r = route ?? computeRoute(p);
  const sched = buildSchedule(p, r);
  const seconds = sched.total * beatSeconds(p) + 2.5;
  const rate = 32000;
  const pause = () => new Promise<void>((res) => window.setTimeout(res, 16));
  onStage?.("render", 0);
  await pause();
  const off = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const bus = makeBus(off, p.field);
  const bs = beatSeconds(p);
  const events = buildEvents(off, p, sched, bus, []);
  for (let i = 0; i < events.length; i++) {
    events[i].run(0.05 + events[i].t * bs);
    if (i % 150 === 149) {
      onStage?.("render", (i + 1) / events.length);
      await pause();
    }
  }
  onStage?.("render", 1);
  await pause();
  const rendered = await off.startRendering();
  onStage?.("encode", 0);
  try {
    return { blob: await encodeMp3(rendered, (ratio) => onStage?.("encode", ratio)), ext: "mp3" };
  } catch {
    return { blob: encodeWav(rendered), ext: "wav" };
  }
}

export function startMetronome(bpm: number, num: number): () => void {
  const c = getAudio();
  const gap = 60 / bpm;
  let next = c.currentTime + 0.1;
  let beat = 0;
  const dest = c.createGain();
  dest.gain.value = 0.9;
  dest.connect(c.destination);
  const id = window.setInterval(() => {
    while (next < c.currentTime + 0.3) {
      playPerc(c, dest, "click", next, beat % num === 0 ? 1 : 0.55);
      next += gap;
      beat++;
    }
  }, 60);
  return () => {
    window.clearInterval(id);
    dest.disconnect();
  };
}
