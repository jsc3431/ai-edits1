import { applyScoreText, newProject } from "./notation";
import { SAMPLES } from "./samples";
import type { Project } from "./types";

export interface KaraokeSong {
  id: string;
  name: string;
  desc: string;
  build: () => Project;
}

const lamb: KaraokeSong = {
  id: "lamb",
  name: "瑪莉有隻小綿羊",
  desc: "公有領域童謠，8 小節，附歌詞",
  build: () => {
    let p = { ...newProject(), name: "瑪莉有隻小綿羊", bpm: 104 };
    p = applyScoreText(p, "3 2 1 2 | 3 3 3 - | 2 2 2 - | 3 5 5 - | 3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1 - - -", "upper");
    p = applyScoreText(
      p,
      "瑪 莉 有 隻 | 小 綿 羊 · | 小 綿 羊 · | 小 綿 羊 · | 瑪 莉 有 隻 | 小 綿 羊 · | 毛 白 如 雪 | · · · ·",
      "lyrics",
    );
    return p;
  },
};

export const KARAOKE_SONGS: KaraokeSong[] = [
  ...SAMPLES.map((s) => ({
    id: s.id,
    name: s.name,
    desc: s.desc,
    build: () => ({ ...s.build(), name: s.name }),
  })),
  lamb,
];
