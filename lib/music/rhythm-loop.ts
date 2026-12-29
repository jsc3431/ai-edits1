import type { Rhythm } from "./catalog";
import { getAudio, playPerc } from "./synth";

const VELOCITY: Record<string, number> = { "1": 0.35, "2": 0.65, "3": 1 };
const LOOKAHEAD = 0.25;

export function startRhythmLoop(rhythm: Rhythm, bpm: number, den = 4, startTime?: number): () => void {
  const ctx = getAudio();
  const beatSeconds = (60 / bpm) * (4 / den);
  let beat = 0;
  let nextTime = startTime ?? ctx.currentTime + 0.1;

  const timer = window.setInterval(() => {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      for (const layer of rhythm.layers) {
        const cells = layer.beats[beat % layer.beats.length];
        const step = beatSeconds / cells.length;
        for (let i = 0; i < cells.length; i++) {
          const velocity = VELOCITY[cells[i]];
          if (velocity) playPerc(ctx, ctx.destination, layer.perc, nextTime + i * step, velocity);
        }
      }
      nextTime += beatSeconds;
      beat++;
    }
  }, 40);

  return () => window.clearInterval(timer);
}
