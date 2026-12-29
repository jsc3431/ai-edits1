import { applyScoreText, newProject } from "./notation";
import type { Project } from "./types";

export interface Sample {
  id: string;
  name: string;
  desc: string;
  build: () => Project;
}

function make(name: string, opts: { timeNum?: number; bpm: number; melody: string; lyrics?: string }): Project {
  let p = newProject();
  p = { ...p, name: `範例：${name}`, timeNum: opts.timeNum ?? 4, bpm: opts.bpm };
  p = applyScoreText(p, opts.melody, "upper");
  if (opts.lyrics) p = applyScoreText(p, opts.lyrics, "lyrics");
  return p;
}

export const SAMPLES: Sample[] = [
  {
    id: "twinkle",
    name: "小星星",
    desc: "12 小節，附歌詞，最適合第一次試試看",
    build: () =>
      make("小星星", {
        bpm: 100,
        melody:
          "1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - | 5 5 4 4 | 3 3 2 - | 5 5 4 4 | 3 3 2 - | 1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -",
        lyrics:
          "一 閃 一 閃 | 亮 晶 晶 · | 滿 天 都 是 | 小 星 星 · | 掛 在 天 上 | 放 光 明 · | 好 像 許 多 | 小 眼 睛 · | 一 閃 一 閃 | 亮 晶 晶 · | 滿 天 都 是 | 小 星 星 ·",
      }),
  },
  {
    id: "birthday",
    name: "生日快樂",
    desc: "三拍子，9 小節",
    build: () =>
      make("生日快樂", {
        timeNum: 3,
        bpm: 96,
        melody: "0 0 5._5 | 6 5 1' | 7 - 5._5 | 6 5 2' | 1' - 5._5 | 5' 3' 1' | 7 6 4'._4' | 3' 1' 2' | 1' - -",
      }),
  },
  {
    id: "ode",
    name: "歡樂頌",
    desc: "貝多芬名曲，12 小節",
    build: () =>
      make("歡樂頌", {
        bpm: 108,
        melody:
          "3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3 -_2 2 - | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2 -_1 1 - | 2 2 3 1 | 2 3_4 3 1 | 2 3_4 3 2 | 1 - - -",
      }),
  },
];
