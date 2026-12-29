export type VoiceKind =
  | "pluck"
  | "bow"
  | "wind"
  | "reed"
  | "brass"
  | "key"
  | "organ"
  | "mallet"
  | "bell"
  | "timp"
  | "synth"
  | "perc";

export interface Instrument {
  id: string;
  name: string;
  cats: string[];
  sub: string;
  voice: VoiceKind;
  perc?: string;
  shift?: number;
  high?: boolean;
}

type Row = [string, Partial<Instrument>?];

function mk(cats: string[], sub: string, voice: VoiceKind, rows: Row[]): Instrument[] {
  return rows.map(([name, extra]) => ({ id: name, name, cats, sub, voice, ...extra }));
}

const percRows = (cats: string[], sub: string, rows: [string, string][]): Instrument[] =>
  rows.map(([name, perc]) => ({ id: name, name, cats, sub, voice: "perc" as VoiceKind, perc }));

const CN = ["cn"];
const W = ["west"];

export const INSTRUMENTS: Instrument[] = [
  ...mk(CN, "吹管", "wind", [["曲笛"], ["梆笛", { high: true }], ["簫"], ["塤"]]),
  ...mk(CN, "吹管", "reed", [["嗩吶", { high: true }], ["管子"], ["巴烏"], ["葫蘆絲"]]),
  ...mk(CN, "吹管", "organ", [["笙"]]),
  ...mk(CN, "拉弦", "bow", [
    ["二胡"],
    ["高胡", { high: true }],
    ["中胡"],
    ["板胡", { high: true }],
    ["革胡", { shift: -12 }],
    ["低音革胡", { shift: -24 }],
  ]),
  ...mk(CN, "彈撥", "pluck", [
    ["古箏"],
    ["古琴", { shift: -12 }],
    ["揚琴"],
    ["琵琶"],
    ["柳琴", { high: true }],
    ["中阮"],
    ["大阮", { shift: -12 }],
    ["三弦"],
    ["月琴"],
  ]),
  ...percRows(["cn", "perc-cn"], "打擊", [
    ["大堂鼓", "drumdeep"],
    ["排鼓", "tom"],
    ["板鼓", "woodhi"],
    ["花盆鼓", "conga"],
    ["手鼓", "tabla"],
    ["大鑼", "gong"],
    ["小鑼", "gonghi"],
    ["大鈸", "cymbal"],
    ["小鈸", "cymbal"],
    ["碰鈴", "chime"],
    ["木魚", "wood"],
    ["梆子", "ban"],
  ]),
  ...mk(["cn", "perc-cn"], "打擊", "bell", [["編鐘"], ["編磬", { high: true }], ["雲鑼", { high: true }]]),
  ...percRows(["perc-cn"], "京劇鑼鼓", [["京劇鑼鼓", "gong"]]),

  ...mk(W, "弦樂", "bow", [
    ["小提琴", { high: true }],
    ["中提琴"],
    ["大提琴", { shift: -12 }],
    ["低音提琴", { shift: -24 }],
  ]),
  ...mk(W, "弦樂", "pluck", [["豎琴"], ["古典吉他"]]),
  ...mk(W, "木管", "wind", [["長笛", { high: true }], ["短笛", { high: true, shift: 12 }]]),
  ...mk(W, "木管", "reed", [
    ["單簧管"],
    ["薩克斯風"],
    ["雙簧管"],
    ["英國管"],
    ["低音管", { shift: -12 }],
  ]),
  ...mk(W, "銅管", "brass", [["小號", { high: true }], ["法國號"], ["長號", { shift: -12 }], ["低音號", { shift: -24 }]]),
  ...mk(W, "鍵盤", "key", [["鋼琴"]]),
  ...mk(W, "鍵盤", "organ", [["管風琴"], ["電子琴"]]),
  ...mk(W, "鍵盤", "pluck", [["大鍵琴"]]),
  ...mk(W, "鍵盤", "bell", [["鋼片琴", { high: true }]]),
  ...mk(W, "流行", "pluck", [["電吉他"], ["電貝斯", { shift: -12 }]]),
  ...mk(["west", "perc-west"], "打擊", "timp", [["定音鼓", { shift: -12 }]]),
  ...mk(["west", "perc-west"], "打擊", "mallet", [["馬林巴木琴"], ["木琴", { high: true }]]),
  ...mk(["west", "perc-west"], "打擊", "bell", [["鐵琴"], ["鐘琴", { high: true }], ["管鐘"]]),
  ...percRows(["west", "perc-west"], "打擊", [
    ["小鼓", "snare"],
    ["大鼓", "kick"],
    ["銅鈸", "cymbal"],
    ["三角鐵", "triangle"],
    ["鈴鼓", "tambo"],
    ["鑼", "gong"],
  ]),

  ...percRows(["perc-world"], "世界民族打擊", [
    ["邦哥鼓", "bongo"],
    ["康加鼓", "conga"],
    ["天巴鼓", "tom"],
    ["牛鈴", "cowbell"],
    ["沙鈴", "shaker"],
    ["金杯鼓", "tabla"],
    ["巫毒鼓", "drumdeep"],
    ["達烏鼓", "tomlow"],
    ["里克鼓", "tambo"],
    ["太鼓", "tomlow"],
    ["塔布拉鼓", "tabla"],
  ]),
  ...mk(["perc-world"], "世界民族打擊", "bell", [["鋼鼓"], ["甘美朗", { high: true }]]),
  ...percRows(["perc-tech"], "日常物件", [
    ["生活道具敲擊", "wood"],
    ["人體拍擊", "clap"],
    ["數位打擊板", "snare"],
    ["效果器", "chime"],
  ]),
  ...mk(["perc-tech"], "科技實驗", "synth", [["電子合成器"]]),

  ...mk(["west", "world"], "民謠與隨身", "pluck", [
    ["烏克麗麗", { high: true }],
    ["木吉他"],
    ["班卓琴", { high: true }],
    ["曼陀林", { high: true }],
  ]),
  ...mk(["west", "world"], "民謠與隨身", "organ", [["手風琴"]]),
  ...mk(["west", "world"], "民謠與隨身", "reed", [["口琴", { high: true }], ["風笛"]]),
  ...mk(["west", "world"], "民謠與隨身", "key", [["電鋼琴"]]),
  ...mk(["world"], "民謠與隨身", "wind", [["陶笛"], ["錫製哨笛", { high: true }]]),
  ...mk(["world", "perc-world"], "療癒音色", "bell", [
    ["卡林巴", { high: true }],
    ["手碟"],
    ["音樂盒", { high: true }],
    ["風鈴", { high: true }],
    ["頌缽", { shift: -12 }],
  ]),

  ...mk(["cn"], "吹管", "wind", [["排簫"]]),
  ...mk(["cn"], "拉弦", "bow", [["京胡", { high: true }], ["殼仔弦"], ["大廣弦"]]),
  ...mk(["cn"], "彈撥", "pluck", [["箜篌"], ["築"], ["瑟", { shift: -12 }]]),

  ...mk(["world"], "東亞", "pluck", [["三味線"], ["日本箏"], ["伽倻琴"], ["獨弦琴"]]),
  ...mk(["world"], "東亞", "wind", [["尺八"], ["大笒"]]),
  ...mk(["world"], "東亞", "bow", [["奚琴", { high: true }]]),
  ...mk(["cn", "world"], "中亞與南亞", "bow", [["馬頭琴"], ["薩朗吉"]]),
  ...mk(["world"], "中亞與南亞", "pluck", [["冬不拉"], ["西塔琴"]]),
  ...mk(["world"], "中亞與南亞", "wind", [["班蘇里笛", { high: true }]]),
  ...mk(["world"], "中東", "pluck", [["烏德琴"], ["薩茲琴"], ["卡農琴", { high: true }]]),
  ...mk(["world"], "中東", "wind", [["納伊笛"]]),
  ...mk(["world"], "歐洲", "pluck", [["魯特琴"], ["巴拉萊卡"], ["齊特琴", { high: true }]]),
  ...mk(["world"], "美洲", "pluck", [["恰蘭戈", { high: true }]]),
  ...mk(["world"], "美洲", "wind", [["排笛", { high: true }]]),
  ...mk(["world"], "非洲", "pluck", [["科拉琴"]]),
  ...mk(["world", "perc-world"], "非洲", "mallet", [["巴拉風木琴"]]),
  ...mk(["world", "cn"], "台灣原民", "reed", [["口簧琴", { high: true }]]),
  ...mk(["world", "cn"], "台灣原民", "wind", [["鼻笛"]]),

  ...percRows(["perc-world"], "世界民族打擊", [
    ["木箱鼓", "tomlow"],
    ["非洲鼓", "drumdeep"],
    ["桑巴鼓", "drumdeep"],
    ["響板", "woodhi"],
    ["刮瓜", "shaker"],
    ["手搖鈴", "chime"],
    ["愛爾蘭手鼓", "tambo"],
    ["阿哥哥鈴", "cowbell"],
  ]),
];

export const INSTRUMENT_MAP = new Map(INSTRUMENTS.map((i) => [i.id, i]));

export const PACKS = [
  { id: "cn", name: "中國樂器", filter: (i: Instrument) => i.cats.includes("cn") },
  { id: "west", name: "西洋樂器", filter: (i: Instrument) => i.cats.includes("west") },
  { id: "mix", name: "中西合奏", filter: (i: Instrument) => i.cats.includes("cn") || i.cats.includes("west") },
  {
    id: "perc",
    name: "打擊樂團",
    filter: (i: Instrument) => i.cats.some((c) => c.startsWith("perc")),
  },
  { id: "world", name: "世界樂器", filter: (i: Instrument) => i.cats.includes("world") },
];

export const PERC_GROUPS = [
  { id: "perc-west", name: "西洋經典打擊" },
  { id: "perc-cn", name: "中華傳統打擊" },
  { id: "perc-world", name: "世界民族打擊" },
  { id: "perc-tech", name: "日常物件與科技實驗" },
];

export interface Rhythm {
  id: string;
  name: string;
  group: "west" | "cn";
  sub: string;
  layers: { perc: string; beats: string[] }[];
}

const R = (id: string, group: "west" | "cn", sub: string, layers: [string, ...string[]][]): Rhythm => ({
  id,
  name: id,
  group,
  sub,
  layers: layers.map(([perc, ...beats]) => ({ perc, beats })),
});

export const RHYTHMS: Rhythm[] = [
  R("機械式節拍器", "west", "節拍器", [["click", "3...", "2...", "2...", "2..."]]),
  R("電子式節拍器", "west", "節拍器", [["tick", "3...", "2...", "2...", "2..."]]),
  R("節拍軌", "west", "節拍器", [["tick", "3.1.", "2.1."], ["hat", "..2.", "..2."]]),
  R("類比鼓機", "west", "鼓機與節奏機", [["kick", "3...", "....", "3..."], ["snare", "....", "3...", "...."], ["hat", "2.2."]]),
  R("取樣鼓機", "west", "鼓機與節奏機", [["kick", "3...", "..2.", "3...", "...."], ["snare", "....", "3...", "....", "3..."], ["hat", "2.1.", "2.1."]]),
  R("自動伴奏節奏機", "west", "鼓機與節奏機", [["kick", "3...", "....", "2.2.", "...."], ["snare", "....", "3...", "....", "3.1."], ["hat", "2.2."]]),
  R("軟體編曲機", "west", "鼓機與節奏機", [["kick", "3..2", "....", "3.2.", "...."], ["clap", "....", "3...", "....", "3..."], ["shaker", "1.1.1.1."]]),
  R("爵士鼓", "west", "傳統打擊", [["kick", "3...", "....", "2...", "...."], ["snare", "....", "3...", "....", "3..."], ["hat", "2.12", "2.12"]]),
  R("沙鈴節奏", "west", "傳統打擊", [["shaker", "2.1.", "1.1."]]),
  R("牛鈴節奏", "west", "傳統打擊", [["cowbell", "3...", "2...", "3...", "2.2."]]),
  R("放克", "west", "傳統打擊", [["kick", "3..2", "..2.", "3...", "...2"], ["snare", "....", "3...", "....", "3.1."], ["hat", "2222"]]),
  R("邦哥鼓節奏", "west", "傳統打擊", [["bongo", "3.2.", "2.3.", "3.2.", "2.32"]]),
  R("大鼓節奏", "west", "傳統打擊", [["kick", "3...", "2...", "3...", "2..."]]),
  R("小鼓節奏", "west", "傳統打擊", [["snare", "....", "3...", "....", "3..."]]),
  R("檀板", "cn", "板類", [["ban", "3...", "2...", "2...", "2..."]]),
  R("牙板", "cn", "板類", [["ban", "3.1.", "2.1."]]),
  R("簡板", "cn", "板類", [["woodhi", "3...", "1.1."]]),
  R("木魚節奏", "cn", "板類", [["wood", "3...", "2...", "2...", "2..."]]),
  R("板鼓節奏", "cn", "鼓類", [["woodhi", "3.1.", "2.2.", "2.1.", "2.22"]]),
  R("堂鼓節奏", "cn", "鼓類", [["drumdeep", "3...", "....", "2...", "...."]]),
  R("排鼓節奏", "cn", "鼓類", [["tom", "3.2.", "2.2.", "3.2.", "2.22"]]),
  R("手鼓節奏", "cn", "鼓類", [["tabla", "3.2.", "2.3."]]),
  R("大鑼節奏", "cn", "鑼鈸鈴類", [["gong", "3...", "....", "....", "...."]]),
  R("小鑼節奏", "cn", "鑼鈸鈴類", [["gonghi", "3...", "....", "2...", "...."]]),
  R("鐃鈸節奏", "cn", "鑼鈸鈴類", [["cymbal", "3...", "....", "....", "2..."]]),
  R("碰鈴節奏", "cn", "鑼鈸鈴類", [["chime", "3...", "....", "2...", "...."]]),
  R("鑼鼓經·急急風", "cn", "鑼鼓經", [["woodhi", "2222", "2222"], ["gong", "3...", "....", "2...", "...."]]),
  R("鑼鼓經·長錘", "cn", "鑼鼓經", [["drumdeep", "3...", "..2.", "3...", "...."], ["woodhi", "....", "2.2.", "....", "2.2."], ["cymbal", "3...", "....", "....", "...."]]),
];

export const RHYTHM_MAP = new Map(RHYTHMS.map((r) => [r.id, r]));

export const GROOVES = [
  { id: "straight", name: "Straight", desc: "平均直拍" },
  { id: "swing", name: "Swing / Shuffle", desc: "後半拍延後，三連音搖擺" },
  { id: "sync", name: "Syncopation", desc: "切分，強調後半拍" },
  { id: "dembow", name: "Reggaeton / Dembow", desc: "雷鬼頓固定節奏型" },
  { id: "half", name: "Half-time", desc: "半速感，重拍落在第三拍" },
];

export const TIME_SIGS: [number, number][] = [
  [4, 4],
  [3, 4],
  [2, 4],
  [6, 8],
  [5, 4],
  [7, 8],
  [12, 8],
  [2, 2],
];

export const TEMPO_PRESETS = [
  { name: "慢板", range: "60–80", bpm: 70 },
  { name: "中板", range: "90–115", bpm: 100 },
  { name: "快板", range: "120–135", bpm: 128 },
  { name: "極快板", range: "140+", bpm: 150 },
];

export interface Dance {
  id: string;
  system: "latin" | "modern" | "social" | "tw" | "songbook" | "classic" | "folk" | "pop";
  num: number;
  den: number;
  bpm: number;
  range: string;
  groove: string;
  count: string;
  feel: string;
  rhythms: string[];
}

export const DANCE_SYSTEMS = [
  { id: "latin", name: "拉丁舞系" },
  { id: "modern", name: "摩登舞系" },
  { id: "social", name: "美式與加勒比海社交舞系" },
  { id: "tw", name: "台灣常見社交舞" },
  { id: "classic", name: "古典與宮廷舞曲" },
  { id: "folk", name: "民俗與地區舞曲" },
  { id: "pop", name: "現代電子與流行" },
  { id: "songbook", name: "歌本標註（卡拉OK／簡譜）" },
];

export const DANCES: Dance[] = [
  { id: "Cha-Cha-Cha", system: "latin", num: 4, den: 4, bpm: 120, range: "112–128", groove: "sync", count: "2, 3, 4&1", feel: "俏皮切分，第四拍後半連兩步", rhythms: ["類比鼓機", "牛鈴節奏"] },
  { id: "Rumba", system: "latin", num: 4, den: 4, bpm: 104, range: "96–108", groove: "straight", count: "慢-快-快 (2-3-4&1)", feel: "抒情緩慢，律動綿長", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Samba", system: "latin", num: 2, den: 4, bpm: 100, range: "96–104", groove: "sync", count: "1 a 2", feel: "巴西嘉年華，彈跳搖擺", rhythms: ["沙鈴節奏", "邦哥鼓節奏"] },
  { id: "Paso Doble", system: "latin", num: 2, den: 4, bpm: 124, range: "120–124", groove: "straight", count: "1 2 (進行曲)", feel: "鬥牛士進行曲，莊重有力", rhythms: ["小鼓節奏", "大鼓節奏"] },
  { id: "Jive", system: "latin", num: 4, den: 4, bpm: 172, range: "168–176", groove: "swing", count: "1 2 3a4 5a6", feel: "搖擺跳躍，快速活潑", rhythms: ["爵士鼓"] },
  { id: "Waltz", system: "modern", num: 3, den: 4, bpm: 88, range: "84–90", groove: "straight", count: "1-2-3", feel: "優雅起伏，重拍在第一拍", rhythms: ["電子式節拍器"] },
  { id: "Tango", system: "modern", num: 4, den: 4, bpm: 128, range: "120–132", groove: "sync", count: "慢慢快快慢", feel: "頓挫乾脆，斷奏鮮明", rhythms: ["類比鼓機"] },
  { id: "Viennese Waltz", system: "modern", num: 3, den: 4, bpm: 176, range: "174–180", groove: "straight", count: "1-2-3 (快旋轉)", feel: "快速旋轉華爾茲", rhythms: ["機械式節拍器"] },
  { id: "Foxtrot", system: "modern", num: 4, den: 4, bpm: 116, range: "112–120", groove: "swing", count: "慢慢快快", feel: "流暢滑行，微搖擺", rhythms: ["爵士鼓"] },
  { id: "Quickstep", system: "modern", num: 4, den: 4, bpm: 204, range: "200–208", groove: "swing", count: "慢快快慢", feel: "輕快跳躍，極快速度", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "Salsa", system: "social", num: 4, den: 4, bpm: 180, range: "160–220", groove: "sync", count: "1 2 3 _ 5 6 7 _", feel: "第四、八拍休止，克拉維節奏", rhythms: ["牛鈴節奏", "邦哥鼓節奏"] },
  { id: "Bachata", system: "social", num: 4, den: 4, bpm: 130, range: "120–140", groove: "straight", count: "1 2 3 tap", feel: "吉他琶音，第四拍輕點", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Merengue", system: "social", num: 2, den: 4, bpm: 130, range: "120–160", groove: "straight", count: "1 2 1 2", feel: "進行式快步，手風琴與刮葫蘆", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Swing / Lindy Hop", system: "social", num: 4, den: 4, bpm: 150, range: "120–180", groove: "swing", count: "6 拍 / 8 拍：step step triple", feel: "爵士搖擺，跳躍三連音", rhythms: ["爵士鼓"] },
  { id: "Bossa Nova", system: "social", num: 4, den: 4, bpm: 130, range: "120–140", groove: "sync", count: "1 2& 3 4&", feel: "巴西輕爵士，沙沙切分", rhythms: ["沙鈴節奏", "簡板"] },
  { id: "Mambo", system: "latin", num: 4, den: 4, bpm: 160, range: "150–180", groove: "sync", count: "2 3 4 (1 休)", feel: "古巴曼波，第一拍休止", rhythms: ["牛鈴節奏", "邦哥鼓節奏"] },
  { id: "Rock and Roll", system: "social", num: 4, den: 4, bpm: 160, range: "150–176", groove: "swing", count: "1 2 3&4 5&6", feel: "搖滾搖擺，後拍重音", rhythms: ["爵士鼓"] },
  { id: "Polka", system: "social", num: 2, den: 4, bpm: 120, range: "110–130", groove: "straight", count: "1 & 2 &", feel: "歡快跳步，進行曲式", rhythms: ["小鼓節奏", "大鼓節奏"] },
  { id: "Disco", system: "social", num: 4, den: 4, bpm: 120, range: "115–128", groove: "straight", count: "四四拍大鼓", feel: "四四拍踩踏，開合镲", rhythms: ["類比鼓機"] },
  { id: "Reggaeton", system: "social", num: 4, den: 4, bpm: 96, range: "90–100", groove: "dembow", count: "3+3+2", feel: "雷鬼頓固定節奏", rhythms: ["類比鼓機"] },
  { id: "Charleston", system: "social", num: 4, den: 4, bpm: 200, range: "180–220", groove: "swing", count: "1 2 3 4 快踢步", feel: "二十年代爵士，輕快踢步", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "Zouk", system: "social", num: 4, den: 4, bpm: 90, range: "80–100", groove: "straight", count: "慢搖 1 2 3 4", feel: "加勒比海慢搖，柔和波浪", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Kizomba", system: "social", num: 4, den: 4, bpm: 95, range: "85–105", groove: "straight", count: "1 2 3 4 低沉律動", feel: "非洲安哥拉情歌，深沉鼓點", rhythms: ["大鼓節奏", "邦哥鼓節奏"] },
  { id: "Slow Foxtrot", system: "modern", num: 4, den: 4, bpm: 100, range: "96–104", groove: "swing", count: "慢慢快快", feel: "緩慢舒展的滑行", rhythms: ["爵士鼓"] },
  { id: "Two Step", system: "social", num: 4, den: 4, bpm: 140, range: "130–150", groove: "straight", count: "快快慢慢", feel: "鄉村雙步，輕快直拍", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Rhumba Bolero", system: "latin", num: 4, den: 4, bpm: 80, range: "70–88", groove: "straight", count: "慢慢快快慢", feel: "波萊羅，深情緩慢", rhythms: ["沙鈴節奏", "邦哥鼓節奏"] },
  { id: "Hip Hop", system: "social", num: 4, den: 4, bpm: 92, range: "85–100", groove: "half", count: "1 2 3 4 重拍在2、4", feel: "街舞重低音，半速感", rhythms: ["取樣鼓機"] },
  { id: "Lambada 蘭巴達", system: "latin", num: 4, den: 4, bpm: 130, range: "120–140", groove: "sync", count: "1 2 3 4 波浪", feel: "巴西起源，速度較快，波浪與旋轉明顯", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Calypso 卡利普索", system: "latin", num: 4, den: 4, bpm: 126, range: "112–140", groove: "sync", count: "1 2& 3 4&", feel: "加勒比島國輕快節奏，切分鮮明", rhythms: ["牛鈴節奏", "沙鈴節奏"] },
  { id: "West Coast Swing 西岸搖擺", system: "social", num: 4, den: 4, bpm: 104, range: "90–120", groove: "swing", count: "1-2-3&4 5&6", feel: "平滑流暢的槽式搖擺，拍點彈性大", rhythms: ["爵士鼓"] },
  { id: "Jitterbug 吉魯巴", system: "tw", num: 4, den: 4, bpm: 150, range: "140–168", groove: "swing", count: "快-快-慢-慢", feel: "輕快活潑的雙人搖擺，步伐較捷舞簡化", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "Blues 勃魯斯", system: "tw", num: 4, den: 4, bpm: 76, range: "68–84", groove: "straight", count: "慢-慢-快-快", feel: "慢板貼舞，平穩緩慢", rhythms: ["爵士鼓"] },
  { id: "Twist 扭扭舞", system: "tw", num: 4, den: 4, bpm: 150, range: "140–160", groove: "straight", count: "重音在 2、4 拍，扭動", feel: "六十年代搖滾節奏，骨盆左右扭動", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "A-Go-Go 阿哥哥", system: "tw", num: 4, den: 4, bpm: 132, range: "120–140", groove: "straight", count: "直拍八分", feel: "輕快直拍，節奏平均，適合擺動手腳", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "Minuet 小步舞曲", system: "classic", num: 3, den: 4, bpm: 108, range: "100–116", groove: "straight", count: "1-2-3 重心在第 1 拍", feel: "優雅莊重，中慢板", rhythms: ["電子式節拍器"] },
  { id: "Mazurka 馬祖卡", system: "classic", num: 3, den: 4, bpm: 132, range: "120–144", groove: "sync", count: "重音在第 2、3 拍", feel: "波蘭起源，重音偏後，與華爾滋不同", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Gavotte 加沃特", system: "classic", num: 4, den: 4, bpm: 112, range: "104–120", groove: "straight", count: "從第 3 拍弱起", feel: "法國起源，弱起拍進入，輕巧端莊", rhythms: ["小鼓節奏"] },
  { id: "Tarantella 塔朗泰拉", system: "classic", num: 6, den: 8, bpm: 170, range: "160–200", groove: "sync", count: "1-2-3 4-5-6 三連音", feel: "義大利南部快速三連音，旋轉跳躍感強", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Polonaise 波蘭舞曲", system: "classic", num: 3, den: 4, bpm: 100, range: "88–112", groove: "sync", count: "1 2&3 步伐穩健", feel: "雄壯行進感，帶切分音型", rhythms: ["小鼓節奏", "大鼓節奏"] },
  { id: "Habanera 哈巴涅拉", system: "folk", num: 2, den: 4, bpm: 108, range: "100–116", groove: "sync", count: "附點八分-十六分-八分-八分", feel: "古巴起源，《卡門》著名節奏", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Conga 康加", system: "folk", num: 4, den: 4, bpm: 120, range: "112–128", groove: "straight", count: "1-2-3-踢", feel: "嘉年華遊行節奏，第 4 拍重音或踢腿", rhythms: ["邦哥鼓節奏", "大鼓節奏"] },
  { id: "Reggae 雷鬼", system: "folk", num: 4, den: 4, bpm: 76, range: "68–84", groove: "half", count: "反拍重音在 2、4 拍與弱拍", feel: "反拍極強，節奏鬆弛", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "Cumbia 康比亞", system: "folk", num: 2, den: 4, bpm: 92, range: "84–100", groove: "straight", count: "短-短-長", feel: "哥倫比亞起源，律動穩定，短短長切分", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Jig 吉格舞", system: "folk", num: 6, den: 8, bpm: 170, range: "150–200", groove: "swing", count: "1-2-3 4-5-6 三連音群組", feel: "愛爾蘭與蘇格蘭快速踢踏感", rhythms: ["小鼓節奏"] },
  { id: "Reel 利爾舞", system: "folk", num: 4, den: 4, bpm: 120, range: "112–132", groove: "straight", count: "連續八分音符", feel: "愛爾蘭民俗，連續均勻的快速奔跑感", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Csárdás 恰達斯", system: "folk", num: 2, den: 4, bpm: 120, range: "80–176", groove: "sync", count: "慢（拉）轉極快（放）", feel: "匈牙利起源，由慢轉為極快", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "Funk 放克", system: "pop", num: 4, den: 4, bpm: 104, range: "96–116", groove: "sync", count: "強調第 1 拍 The One", feel: "強調第 1 拍與反覆切分的貝斯律動", rhythms: ["爵士鼓", "取樣鼓機"] },
  { id: "R&B 節奏藍調", system: "pop", num: 4, den: 4, bpm: 86, range: "70–100", groove: "half", count: "拍點鬆弛 Laid-back", feel: "拍點鬆弛，適合身體波浪", rhythms: ["取樣鼓機"] },
  { id: "Afrobeats 阿非利卡節拍", system: "pop", num: 4, den: 4, bpm: 108, range: "98–112", groove: "sync", count: "多重交錯切分", feel: "西非交錯切分鼓點，骨盆與肩部律動", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "Breakbeat 霹靂舞碎拍", system: "pop", num: 4, den: 4, bpm: 112, range: "100–130", groove: "sync", count: "非對稱切分", feel: "切分鼓點，適合定格與地板動作", rhythms: ["取樣鼓機", "爵士鼓"] },
  { id: "Ska 斯卡", system: "pop", num: 4, den: 4, bpm: 140, range: "120–160", groove: "straight", count: "反拍彈跳", feel: "雷鬼前身，速度較快，吉他與銅管反拍彈跳", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "March 進行曲", system: "pop", num: 2, den: 4, bpm: 112, range: "100–120", groove: "straight", count: "左-右-左-右", feel: "嚴格均勻的重拍，步伐整齊有力", rhythms: ["小鼓節奏", "大鼓節奏"] },
  { id: "歌本·慢四", system: "songbook", num: 4, den: 4, bpm: 72, range: "64–80", groove: "straight", count: "慢-慢-快-快", feel: "歌本最常見的抒情慢歌，速度平穩，適合慢步貼舞", rhythms: ["爵士鼓"] },
  { id: "歌本·中四", system: "songbook", num: 4, den: 4, bpm: 100, range: "92–110", groove: "swing", count: "慢慢快快", feel: "速度介於慢歌與快歌之間的四四拍流行曲", rhythms: ["爵士鼓"] },
  { id: "歌本·快四", system: "songbook", num: 4, den: 4, bpm: 140, range: "130–150", groove: "straight", count: "快快慢慢", feel: "輕快四四拍，早期國台語輕快歌曲常見", rhythms: ["小鼓節奏", "沙鈴節奏"] },
  { id: "歌本·慢三", system: "songbook", num: 3, den: 4, bpm: 88, range: "84–90", groove: "straight", count: "1-2-3", feel: "抒情圓舞曲，老歌與情歌常見", rhythms: ["電子式節拍器"] },
  { id: "歌本·快三", system: "songbook", num: 3, den: 4, bpm: 176, range: "174–180", groove: "straight", count: "1-2-3（快旋轉）", feel: "速度較快的三拍子，旋轉感強", rhythms: ["機械式節拍器"] },
  { id: "歌本·探戈", system: "songbook", num: 4, den: 4, bpm: 120, range: "112–132", groove: "sync", count: "慢慢快快慢", feel: "戲劇感強、切分俐落，老式台語歌與演歌改編曲常見", rhythms: ["類比鼓機"] },
  { id: "歌本·恰恰", system: "songbook", num: 4, den: 4, bpm: 120, range: "112–128", groove: "sync", count: "2, 3, 4&1", feel: "尾拍有清楚三連快步，台語舞曲大宗", rhythms: ["類比鼓機", "牛鈴節奏"] },
  { id: "歌本·倫巴", system: "songbook", num: 4, den: 4, bpm: 100, range: "92–108", groove: "straight", count: "快-快-慢", feel: "浪漫抒情，中慢板，強調臀部律動", rhythms: ["邦哥鼓節奏", "沙鈴節奏"] },
  { id: "歌本·吉魯巴", system: "songbook", num: 4, den: 4, bpm: 150, range: "140–168", groove: "swing", count: "快-快-慢-慢", feel: "活潑輕快的雙人搖擺舞曲", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "歌本·曼波", system: "songbook", num: 4, den: 4, bpm: 160, range: "150–180", groove: "sync", count: "快-快-慢", feel: "拉丁切分感強，氣氛熱鬧", rhythms: ["牛鈴節奏", "邦哥鼓節奏"] },
  { id: "歌本·森巴", system: "songbook", num: 2, den: 4, bpm: 100, range: "96–104", groove: "sync", count: "1 a 2", feel: "彈跳感強，充滿嘉年華氣氛的快歌", rhythms: ["沙鈴節奏", "邦哥鼓節奏"] },
  { id: "歌本·波麗露", system: "songbook", num: 4, den: 4, bpm: 80, range: "70–88", groove: "straight", count: "慢慢快快慢", feel: "慢板抒情，帶淡淡拉丁異國情調", rhythms: ["沙鈴節奏", "邦哥鼓節奏"] },
  { id: "歌本·迪斯可", system: "songbook", num: 4, den: 4, bpm: 120, range: "115–128", groove: "straight", count: "四四拍大鼓", feel: "穩定四四拍大鼓，1980–90 年代舞曲常見", rhythms: ["類比鼓機"] },
  { id: "歌本·阿哥哥", system: "songbook", num: 4, den: 4, bpm: 132, range: "120–140", groove: "straight", count: "直拍八分", feel: "1960–70 年代輕快直拍舞曲", rhythms: ["爵士鼓", "沙鈴節奏"] },
  { id: "歌本·搖滾", system: "songbook", num: 4, den: 4, bpm: 140, range: "120–160", groove: "swing", count: "強重拍", feel: "重拍明確，後拍重音", rhythms: ["爵士鼓"] },
  { id: "歌本·慢搖滾 (12/8)", system: "songbook", num: 12, den: 8, bpm: 76, range: "60–84", groove: "swing", count: "1-2-3 2-2-3 3-2-3 4-2-3", feel: "三連音起伏，早期經典情歌常見", rhythms: ["爵士鼓"] },
  { id: "歌本·靈魂藍調", system: "songbook", num: 4, den: 4, bpm: 86, range: "70–100", groove: "half", count: "拍點略鬆弛", feel: "帶律動切分，多見於現代流行歌譜", rhythms: ["取樣鼓機"] },
  { id: "歌本·進行曲", system: "songbook", num: 2, den: 4, bpm: 112, range: "100–120", groove: "straight", count: "左-右-左-右", feel: "節奏整齊有力，步伐感明確", rhythms: ["小鼓節奏", "大鼓節奏"] },
  { id: "歌本·演歌", system: "songbook", num: 4, den: 4, bpm: 66, range: "56–76", groove: "half", count: "慢板拖拍，適合轉音", feel: "台語苦情歌，拖拍感強", rhythms: ["爵士鼓"] },
  { id: "歌本·民謠鄉村", system: "songbook", num: 4, den: 4, bpm: 112, range: "100–124", groove: "straight", count: "快快慢慢", feel: "輕快穩定的吉他伴奏節奏", rhythms: ["小鼓節奏", "沙鈴節奏"] },
];

type Layer = [string, ...string[]];

// 每個舞步一組完整的多層節奏器：每層一個打擊音色，每拍 4 格（數字 1-3 為力度，. 為休止）
export const DANCE_PATTERNS: Record<string, Layer[]> = {
  "Cha-Cha-Cha": [
    ["kick", "3...", "....", "3...", "...."],
    ["woodhi", "....", "3...", "....", "3.2."],
    ["cowbell", "2...", "2...", "2...", "2.2."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  Rumba: [
    ["kick", "3...", "....", "2...", "...."],
    ["bongo", "....", "2.3.", "....", "2.3."],
    ["woodhi", "3...", "....", "..3.", "...."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  Samba: [
    ["kick", "3.2.", "3.2."],
    ["tabla", "..2.", "2.2."],
    ["shaker", "2222", "2222"],
    ["cowbell", "3...", "..3."],
  ],
  "Paso Doble": [
    ["kick", "3...", "3..."],
    ["snare", "....", "3.2."],
    ["cymbal", "3...", "...."],
    ["woodhi", "2.2.", "2.2."],
  ],
  Jive: [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["cowbell", "1...", "....", "1...", "...."],
  ],
  Waltz: [
    ["kick", "3...", "....", "...."],
    ["woodhi", "....", "2.2.", "2.2."],
    ["hat", "1...", "1...", "1..."],
    ["chime", "2...", "....", "...."],
  ],
  Tango: [
    ["kick", "3...", "3...", "2...", "3..."],
    ["woodhi", "....", "....", "3.3.", "...."],
    ["snare", "....", "2...", "....", "3..."],
    ["shaker", "2.1.", "2.1.", "2.1.", "2.1."],
  ],
  "Viennese Waltz": [
    ["kick", "3...", "....", "...."],
    ["hat", "....", "2...", "2..."],
    ["tick", "2...", "1...", "1..."],
    ["chime", "3...", "....", "...."],
  ],
  Foxtrot: [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["woodhi", "....", "....", "....", "2..."],
  ],
  Quickstep: [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3.2."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  Salsa: [
    ["woodhi", "3...", "..3.", "....", "3..."],
    ["cowbell", "3...", "2...", "3...", "2..."],
    ["bongo", "....", "2.3.", "....", "2.32"],
    ["tabla", "....", "3...", "....", "3.2."],
  ],
  Bachata: [
    ["kick", "3...", "....", "3...", "...."],
    ["bongo", "3...", "2.2.", "3...", "2.2."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
    ["tick", "....", "....", "....", "3..."],
  ],
  Merengue: [
    ["kick", "3...", "3..."],
    ["tom", "3.2.", "2.2."],
    ["shaker", "2222", "2222"],
    ["snare", "....", "2..."],
  ],
  "Swing / Lindy Hop": [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "....", "2...", "....", "2..."],
    ["cymbal", "2...", "2.1.", "2...", "2.1."],
  ],
  Mambo: [
    ["woodhi", "....", "3...", "2...", "3..."],
    ["cowbell", "3...", "3...", "3...", "3..."],
    ["conga", "....", "2.3.", "2...", "2.3."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "Rock and Roll": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2..1", "2..1", "2..1", "2..1"],
    ["clap", "....", "....", "....", "2..."],
  ],
  Polka: [
    ["kick", "3...", "...."],
    ["snare", "....", "3.2."],
    ["tambo", "2...", "2..."],
    ["woodhi", "1.1.", "1.1."],
  ],
  Disco: [
    ["kick", "3...", "3...", "3...", "3..."],
    ["clap", "....", "3...", "....", "3..."],
    ["hat", "..3.", "..3.", "..3.", "..3."],
    ["shaker", "1111", "1111", "1111", "1111"],
  ],
  Reggaeton: [
    ["kick", "3...", "3...", "3...", "3..."],
    ["snare", "...3", "..3.", "...3", "..3."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["cowbell", "1...", "....", "1...", "...."],
  ],
  Charleston: [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["woodhi", "3...", "..2.", "3...", "..2."],
  ],
  Zouk: [
    ["kick", "3...", "....", "2...", "...."],
    ["bongo", "2.2.", "3...", "2.2.", "3..."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
    ["chime", "2...", "....", "....", "...."],
  ],
  Kizomba: [
    ["kick", "3...", "2...", "3...", "2..."],
    ["conga", "....", "2.3.", "....", "2.3."],
    ["tick", "1.1.", "1.1.", "1.1.", "1.1."],
    ["shaker", "..1.", "..1.", "..1.", "..1."],
  ],
  "Slow Foxtrot": [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "2...", "....", "2..."],
    ["hat", "2.1.", "2.1.", "2.1.", "2.1."],
  ],
  "Two Step": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["shaker", "2.2.", "2.2.", "2.2.", "2.2."],
    ["woodhi", "1...", "1...", "1...", "1..."],
  ],
  "Rhumba Bolero": [
    ["kick", "3...", "....", "2...", "...."],
    ["bongo", "....", "2.3.", "....", "2.3."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
    ["chime", "2...", "....", "....", "...."],
  ],
  "Hip Hop": [
    ["kick", "3...", "..2.", "....", "3.2."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.22"],
    ["clap", "....", "2...", "....", "2..."],
  ],
  "Bossa Nova": [
    ["woodhi", "3...", "..3.", "....", "3..."],
    ["kick", "3...", "..2.", "3...", "...."],
    ["shaker", "2.2.", "2.2.", "2.2.", "2.2."],
    ["wood", "....", "....", "3...", "...."],
  ],
  "Lambada 蘭巴達": [
    ["kick", "3...", "....", "2...", "..2."],
    ["bongo", "....", "2.3.", "....", "2.3."],
    ["woodhi", "....", "3...", "....", "3..."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "Calypso 卡利普索": [
    ["kick", "3...", "....", "3...", "..2."],
    ["conga", "....", "2.3.", "....", "2.3."],
    ["cowbell", "2...", "2...", "2...", "2..."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "West Coast Swing 西岸搖擺": [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2..1", "2..1", "2..1", "2..1"],
    ["woodhi", "....", "....", "....", "2.2."],
  ],
  "Jitterbug 吉魯巴": [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["cowbell", "1...", "....", "1...", "...."],
  ],
  "Blues 勃魯斯": [
    ["kick", "3...", "....", "2...", "...."],
    ["snare", "....", "2...", "....", "2..."],
    ["hat", "2.1.", "2.1.", "2.1.", "2.1."],
    ["chime", "2...", "....", "....", "...."],
  ],
  "Twist 扭扭舞": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["tambo", "....", "2...", "....", "2..."],
  ],
  "A-Go-Go 阿哥哥": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["tambo", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "Minuet 小步舞曲": [
    ["kick", "3...", "....", "...."],
    ["woodhi", "....", "2...", "2..."],
    ["chime", "2...", "....", "...."],
    ["tick", "1...", "1...", "1..."],
  ],
  "Mazurka 馬祖卡": [
    ["kick", "2...", "....", "...."],
    ["snare", "....", "3.2.", "3..."],
    ["woodhi", "....", "....", "2..."],
    ["shaker", "1.1.", "1.1.", "1.1."],
  ],
  "Gavotte 加沃特": [
    ["kick", "3...", "....", "2...", "...."],
    ["wood", "....", "....", "3...", "2.2."],
    ["tick", "1...", "1...", "1...", "1..."],
    ["chime", "2...", "....", "....", "...."],
  ],
  "Tarantella 塔朗泰拉": [
    ["kick", "3", ".", ".", "2", ".", "."],
    ["tambo", "3", "1", "1", "3", "1", "1"],
    ["woodhi", ".", ".", "2", ".", ".", "2"],
  ],
  "Polonaise 波蘭舞曲": [
    ["kick", "3...", "....", "3..."],
    ["snare", "....", "2.2.", "2.2."],
    ["cymbal", "2...", "....", "...."],
    ["woodhi", "3...", "2...", "2..."],
  ],
  "Habanera 哈巴涅拉": [
    ["kick", "3..2", "3.2."],
    ["conga", "....", "2.2."],
    ["shaker", "1.1.", "1.1."],
  ],
  "Conga 康加": [
    ["kick", "3...", "....", "3...", "...."],
    ["conga", "2...", "2...", "2...", "3.3."],
    ["cowbell", "2...", "....", "2...", "3..."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "Reggae 雷鬼": [
    ["kick", "....", "....", "3...", "...."],
    ["snare", "....", "....", "3...", "...."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["woodhi", "..3.", "..3.", "..3.", "..3."],
  ],
  "Cumbia 康比亞": [
    ["kick", "3...", "2..."],
    ["conga", "2.2.", "3..."],
    ["woodhi", "3.3.", "3..."],
    ["shaker", "2222", "2222"],
  ],
  "Jig 吉格舞": [
    ["kick", "3", ".", ".", "3", ".", "."],
    ["snare", ".", "2", "2", ".", "2", "2"],
    ["woodhi", "3", ".", "2", "3", ".", "2"],
  ],
  "Reel 利爾舞": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "2...", "....", "2..."],
    ["wood", "2.2.", "2.2.", "2.2.", "2.2."],
    ["shaker", "1.1.", "1.1.", "1.1.", "1.1."],
  ],
  "Csárdás 恰達斯": [
    ["kick", "3...", "...."],
    ["snare", "....", "3.2."],
    ["woodhi", "2.2.", "2.2."],
    ["cymbal", "2...", "...."],
  ],
  "Funk 放克": [
    ["kick", "3...", "..2.", ".2..", "...."],
    ["snare", "....", "3..1", "..1.", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["woodhi", "3...", "....", "....", "...."],
  ],
  "R&B 節奏藍調": [
    ["kick", "3...", "....", "..3.", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
    ["clap", "....", "2...", "....", "2..."],
  ],
  "Afrobeats 阿非利卡節拍": [
    ["kick", "3...", "....", "3...", "..2."],
    ["conga", "..2.", "3...", "..2.", "3.2."],
    ["cowbell", "3...", "..2.", "....", "3..."],
    ["shaker", "2.1.", "2.1.", "2.1.", "2.1."],
  ],
  "Breakbeat 霹靂舞碎拍": [
    ["kick", "3...", "...3", "..3.", "...."],
    ["snare", "....", "3...", "....", "3.2."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
  ],
  "Ska 斯卡": [
    ["kick", "3...", "....", "3...", "...."],
    ["snare", "....", "3...", "....", "3..."],
    ["woodhi", "..3.", "..3.", "..3.", "..3."],
    ["hat", "2.2.", "2.2.", "2.2.", "2.2."],
  ],
  "March 進行曲": [
    ["kick", "3...", "2..."],
    ["snare", "2.2.", "2.2."],
    ["cymbal", "3...", "...."],
  ],
  "歌本·慢搖滾 (12/8)": [
    ["kick", "3", ".", ".", ".", ".", ".", "2", ".", ".", ".", ".", "."],
    ["snare", ".", ".", ".", "3", ".", ".", ".", ".", ".", "3", ".", "."],
    ["hat", "2", "1", "1", "2", "1", "1", "2", "1", "1", "2", "1", "1"],
  ],
  "歌本·演歌": [
    ["kick", "3...", "....", "....", "2..."],
    ["snare", "....", "....", "3...", "...."],
    ["hat", "2...", "1...", "2...", "1..."],
    ["chime", "2...", "....", "....", "...."],
  ],
};

// 歌本標註與同名舞步共用同一組鼓點
const SONGBOOK_ALIASES: Record<string, string> = {
  "歌本·慢四": "Blues 勃魯斯",
  "歌本·中四": "Slow Foxtrot",
  "歌本·快四": "Two Step",
  "歌本·慢三": "Waltz",
  "歌本·快三": "Viennese Waltz",
  "歌本·探戈": "Tango",
  "歌本·恰恰": "Cha-Cha-Cha",
  "歌本·倫巴": "Rumba",
  "歌本·吉魯巴": "Jitterbug 吉魯巴",
  "歌本·曼波": "Mambo",
  "歌本·森巴": "Samba",
  "歌本·波麗露": "Rhumba Bolero",
  "歌本·迪斯可": "Disco",
  "歌本·阿哥哥": "A-Go-Go 阿哥哥",
  "歌本·搖滾": "Rock and Roll",
  "歌本·靈魂藍調": "R&B 節奏藍調",
  "歌本·進行曲": "March 進行曲",
  "歌本·民謠鄉村": "Two Step",
};
for (const [alias, source] of Object.entries(SONGBOOK_ALIASES)) DANCE_PATTERNS[alias] = DANCE_PATTERNS[source];

export const danceRhythmId = (id: string) => `舞步·${id}`;

export const DANCE_RHYTHMS: Rhythm[] = DANCES.map((d) =>
  R(danceRhythmId(d.id), "west", "舞步", DANCE_PATTERNS[d.id] ?? [["tick", "3...", "2...", "2...", "2..."]]),
);
DANCE_RHYTHMS.forEach((r) => RHYTHM_MAP.set(r.id, r));

export const SECTIONS = [
  { id: "intro", name: "前奏", short: "前奏" },
  { id: "A", name: "主歌 A", short: "A" },
  { id: "B", name: "導歌 B", short: "B" },
  { id: "C", name: "副歌 C", short: "C" },
  { id: "inter", name: "間奏", short: "間奏" },
  { id: "D", name: "橋段 D", short: "D" },
  { id: "outro", name: "尾奏", short: "尾奏" },
];

export interface SymbolDef {
  code: string;
  glyph: string;
  name: string;
  desc: string;
}

export const ANN_SYMBOLS: SymbolDef[] = [
  { code: "tie", glyph: "⌒", name: "延音線", desc: "同音連線，時值相加，第二音不重唱" },
  { code: "slur", glyph: "‿", name: "圓滑線", desc: "不同音連線，多音連貫圓滑" },
  { code: "stac", glyph: "▼", name: "斷音記號", desc: "短促有彈性" },
  { code: "hold", glyph: "—", name: "保持音記號", desc: "唱滿時值且音量飽滿" },
  { code: "ferm", glyph: "𝄐", name: "自由延長記號", desc: "可自由延長拍子" },
  { code: "breath", glyph: "∨", name: "換氣記號", desc: "提示換氣，該拍略為收短" },
  { code: "ch:C", glyph: "C", name: "和弦", desc: "標示和弦，播放時鋪上三和弦（可改字母，如 ch:Am）" },
  { code: "rs", glyph: "||:", name: "反覆開始", desc: "重複唱奏一次，前方無 ||: 則從最開頭重來" },
  { code: "re", glyph: ":||", name: "反覆結束", desc: "回到 ||: 重複一次" },
  { code: "v1", glyph: "1.", name: "第一房", desc: "只在第 1 遍演奏，之後反覆時跳過" },
  { code: "v2", glyph: "2.", name: "第二房", desc: "只在第 2 遍演奏" },
  { code: "v3", glyph: "3.", name: "第三房", desc: "只在第 3 遍演奏" },
  { code: "v4", glyph: "4.", name: "第四房", desc: "只在第 4 遍演奏" },
  { code: "v1_2", glyph: "1~2.", name: "第 1~2 房", desc: "第 1、2 遍都演奏（合併房）" },
  { code: "v1_3", glyph: "1~3.", name: "第 1~3 房", desc: "第 1 到 3 遍都演奏，並加連結符號" },
  { code: "x2", glyph: "×2", name: "反覆 2 次", desc: "標在 ||: 到 :|| 之間任一小節，指定該段共演奏 2 遍" },
  { code: "x3", glyph: "×3", name: "反覆 3 次", desc: "指定該段共演奏 3 遍，例如間奏重複 3 次" },
  { code: "x4", glyph: "×4", name: "反覆 4 次", desc: "指定該段共演奏 4 遍" },
  { code: "dc", glyph: "D.C.", name: "D.C.", desc: "回到最開頭，直到 Fine 或雙細線結束" },
  { code: "ds", glyph: "D.S.", name: "D.S.", desc: "回到 𝄋 處繼續，直到 Fine 結束" },
  { code: "segno", glyph: "𝄋", name: "段落記號", desc: "D.S. 的回跳目標" },
  { code: "tocoda", glyph: "To ⊕", name: "To Coda", desc: "反覆中第二次遇到時跳至 Coda 段落" },
  { code: "coda", glyph: "⊕", name: "Coda", desc: "尾聲段落起點" },
  { code: "fine", glyph: "Fine", name: "Fine", desc: "結束" },
  { code: "dim", glyph: "dim.", name: "漸弱", desc: "尾奏漸弱" },
  { code: "rit", glyph: "rit.", name: "漸慢", desc: "尾奏漸慢" },
];

export const MELODY_SYMBOLS: SymbolDef[] = [
  { code: "1-7", glyph: "1 2 3 4 5 6 7", name: "音高", desc: "音高數字 1～7，0 為休止符" },
  { code: "'", glyph: "5'", name: "高音點", desc: "每加一個 ' 升高八度，可疊加" },
  { code: ",", glyph: "5,", name: "低音點", desc: "每加一個 , 降低八度，可疊加" },
  { code: "-", glyph: "5 -", name: "增時線", desc: "每多一條延長一拍" },
  { code: "_", glyph: "[ 5 6 ]", name: "減時線", desc: "同拍放兩個音為半拍，四個音為四分之一拍" },
  { code: ".", glyph: "5.", name: "附點", desc: "延長前音符一半時值" },
  { code: "#", glyph: "♯4", name: "升記號", desc: "升高半音（#4）" },
  { code: "b", glyph: "♭7", name: "降記號", desc: "降低半音（b7）" },
  { code: "n", glyph: "♮4", name: "還原記號", desc: "取消同小節內先前的升降（n4）" },
];

export interface FieldMode {
  id: string;
  name: string;
  channels: string;
  desc: string;
}

export const FIELD_MODES: FieldMode[] = [
  { id: "mono", name: "單聲道", channels: "1.0", desc: "所有聲部置中，最穩定相容" },
  { id: "stereo", name: "立體聲", channels: "2.0", desc: "依各聲部位置左右分布" },
  { id: "bass", name: "加重低音", channels: "2.1", desc: "立體聲並強化低頻厚度" },
  { id: "surround", name: "平面環繞", channels: "5.1", desc: "加入延遲副聲道製造包圍感" },
  { id: "3d", name: "3D 全景聲", channels: "Object", desc: "聲部在三維空間內定位" },
  { id: "virtual", name: "虛擬環繞", channels: "2.0 → 環繞", desc: "耳機或雙喇叭模擬環繞" },
  { id: "binaural", name: "雙耳空間音訊", channels: "HRTF", desc: "頭部相關傳輸函數，耳機最佳" },
];

export const PARTS = [
  { id: "upper", name: "上音軌" },
  { id: "lower", name: "下音軌" },
  { id: "res", name: "配音軌" },
  { id: "trans", name: "配音樂器" },
  { id: "rhythm", name: "節奏器" },
  { id: "sfx", name: "插音軌" },
];

export const LANGUAGES = [
  { code: "zh-TW", name: "繁體中文" },
  { code: "en", name: "English" },
  { code: "zh-CN", name: "简体中文" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "th", name: "ไทย" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "ms", name: "Bahasa Melayu" },
  { code: "fil", name: "Filipino" },
  { code: "hi", name: "हिन्दी" },
  { code: "bn", name: "বাংলা" },
  { code: "ur", name: "اردو" },
  { code: "ar", name: "العربية" },
  { code: "fa", name: "فارسی" },
  { code: "he", name: "עברית" },
  { code: "tr", name: "Türkçe" },
  { code: "ru", name: "Русский" },
  { code: "uk", name: "Українська" },
  { code: "pl", name: "Polski" },
  { code: "de", name: "Deutsch" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
  { code: "pt", name: "Português" },
  { code: "it", name: "Italiano" },
  { code: "nl", name: "Nederlands" },
  { code: "sv", name: "Svenska" },
  { code: "no", name: "Norsk" },
  { code: "da", name: "Dansk" },
  { code: "fi", name: "Suomi" },
  { code: "el", name: "Ελληνικά" },
  { code: "cs", name: "Čeština" },
  { code: "hu", name: "Magyar" },
  { code: "ro", name: "Română" },
  { code: "sw", name: "Kiswahili" },
  { code: "ta", name: "தமிழ்" },
];

export const SPEECH_LOCALES: Record<string, string> = {
  "zh-TW": "zh-TW",
  en: "en-US",
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  ko: "ko-KR",
  vi: "vi-VN",
  th: "th-TH",
  id: "id-ID",
  ms: "ms-MY",
  fil: "fil-PH",
  hi: "hi-IN",
  bn: "bn-BD",
  ur: "ur-PK",
  ar: "ar-SA",
  fa: "fa-IR",
  he: "he-IL",
  tr: "tr-TR",
  ru: "ru-RU",
  uk: "uk-UA",
  pl: "pl-PL",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  pt: "pt-BR",
  it: "it-IT",
  nl: "nl-NL",
  sv: "sv-SE",
  no: "nb-NO",
  da: "da-DK",
  fi: "fi-FI",
  el: "el-GR",
  cs: "cs-CZ",
  hu: "hu-HU",
  ro: "ro-RO",
  sw: "sw-KE",
  ta: "ta-IN",
};

export const ADMINS = [
  { user: "Jsc343", email: "a0988576990@gmail.com" },
  { user: "Tyl023", email: "a0931653580@gmail.com" },
  { user: "Cty300", email: "a0936753580@gmail.com" },
  { user: "Cty301", email: "a0932158918@gmail.com" },
  { user: "Wmt520", email: "a0965446949@gmail.com" },
  { user: "Cjl300", email: "a0984368296@gmail.com" },
];

export function isAdmin(user?: string | null, email?: string | null): boolean {
  if (!user || !email) return false;
  return ADMINS.some(
    (a) => a.user.toLowerCase() === user.toLowerCase() && a.email.toLowerCase() === email.trim().toLowerCase(),
  );
}

export const SOUND_CATEGORIES = ["人聲", "動物", "場所", "情境", "自然", "車輛", "風雨", "雷電", "生活"];
