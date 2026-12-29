import type { HelpPage } from "@/lib/help-content";

interface Entry {
  zn: string;
  en: string;
  zh: [string, string, string];
  e: [string, string, string];
}

const ENTRIES: Record<string, Entry> = {
  piano: {
    zn: "鋼琴",
    en: "Piano",
    zh: [
      "西洋鍵盤樂器，白鍵是 1 2 3 4 5 6 7，黑鍵是升降半音，音域很寬，是學樂理最常用的樂器。",
      "直接按鍵彈奏。手指在琴鍵上滑動，會依序發出連貫的滑音，只有第一下計入成績。畫面上的切換按鈕可以選直式或橫式排列。",
      "先找到中音 1，再往左右擴展。鍵盤上方的低、中、高音按鈕，是把鍵盤捲到對應位置的捷徑。",
    ],
    e: [
      "A Western keyboard instrument. White keys are 1 to 7 and black keys are the sharps and flats. Its range is wide, so it is the most common instrument for learning music theory.",
      "Press the keys to play. Sliding a finger across the keys plays a smooth glissando, and only the first note counts toward your score. Use the layout button on screen to switch between vertical and horizontal.",
      "Find middle 1 first, then expand left and right. The low, middle and high buttons above the keyboard are shortcuts that scroll the keyboard to that range.",
    ],
  },
  yangqin: {
    zn: "揚琴",
    en: "Yangqin",
    zh: [
      "中國的敲弦樂器，用兩支琴竹敲打繃緊的琴弦發聲，聲音清脆明亮，像串串珍珠。",
      "點擊或用手指在弦上滑動，就是用琴竹敲打。畫面分成低、中、高三組音，滑過多根弦就是刮奏，只有第一下計入成績。",
      "先在中音那一組練熟，再移到低音和高音組。",
    ],
    e: [
      "A Chinese hammered string instrument. Two bamboo hammers strike tightly stretched strings, giving a bright, crisp sound like a string of pearls.",
      "Tap or slide a finger across the strings, just like striking with the hammers. The board is split into low, middle and high groups. Sliding across several strings is a glissando, and only the first note counts toward your score.",
      "Practice the middle group until it feels natural, then move to the low and high groups.",
    ],
  },
  glock: {
    zn: "鐘琴",
    en: "Glockenspiel",
    zh: [
      "一排金屬琴片，用小槌敲打，聲音像小鈴鐺，高亢清亮。",
      "點琴片敲出聲音，手指滑過多片就是刮奏，只有第一下計入成績。",
      "琴片比較小，點在琴片中間最準。",
    ],
    e: [
      "A row of metal bars struck with small mallets. The sound is high and clear, like little bells.",
      "Tap a bar to play it. Sliding across several bars is a glissando, and only the first note counts toward your score.",
      "The bars are small, so tapping the middle of each bar is the most accurate.",
    ],
  },
  marimba: {
    zn: "木琴",
    en: "Marimba",
    zh: [
      "西洋敲擊樂器，木製琴條配上共鳴管，聲音溫暖圓潤。",
      "點琴條敲出聲音，手指滑過多條就是刮奏，只有第一下計入成績。",
      "琴條比較長，點哪裡都可以，先求節奏穩，再求音準。",
    ],
    e: [
      "A Western percussion instrument with wooden bars above resonator tubes. The sound is warm and round.",
      "Tap a bar to play it. Sliding across several bars is a glissando, and only the first note counts toward your score.",
      "The bars are long, so you can tap anywhere on them. Aim for a steady beat first, then accurate pitch.",
    ],
  },
  kalimba: {
    zn: "卡林巴",
    en: "Kalimba",
    zh: [
      "拇指琴，源自非洲，金屬琴齒固定在木盒上，聲音像小音樂盒。",
      "用拇指撥琴齒的尖端。最低音在正中央，其餘音左右交錯往外越來越高，畫面也是這樣排列，不是由低到高排成一排。",
      "找音時不要從左到右找，要記住「中間最低、往外變高、左右交錯」。",
    ],
    e: [
      "The thumb piano, originally from Africa. Metal tines are fixed to a wooden box, and it sounds like a little music box.",
      "Pluck the tip of each tine with your thumb. The lowest note is in the center, and the other notes alternate left and right, getting higher toward the outside. The screen uses the same layout, not a low-to-high row.",
      "Do not look for notes from left to right. Remember: lowest in the middle, higher toward the outside, alternating sides.",
    ],
  },
  handpan: {
    zn: "手碟",
    en: "Handpan",
    zh: [
      "瑞士發明的飛碟形金屬打擊樂器，聲音空靈悠遠，常用來冥想。",
      "中央是低音 1，外圈從正上方順時針是 2 3 4 5 6 7 和高音 1。手指輕敲音場，也可以滑過連奏。",
      "敲的力道輕一點，手碟本來就是輕敲的樂器。",
    ],
    e: [
      "A saucer-shaped steel instrument invented in Switzerland. The sound is airy and far-reaching, often used for meditation.",
      "The center is low 1. On the outer ring, going clockwise from the top, are 2 3 4 5 6 7 and high 1. Tap a note field lightly, or slide across several to play them in a row.",
      "Tap gently. The handpan is meant to be played softly.",
    ],
  },
  panpipe: {
    zn: "排笛",
    en: "Panpipes",
    zh: [
      "把長短不同的管子排成一列，吹管口發聲，管子越短音越高，聲音柔和空靈。",
      "手指在管口上橫向滑過，就像吹排笛一樣連奏。",
      "先記住最長的管子是低音，往短的方向音越高。",
    ],
    e: [
      "Tubes of different lengths are lined up in a row and played by blowing across the openings. The shorter the tube, the higher the note. The sound is soft and airy.",
      "Slide your finger sideways across the tube openings, just like playing panpipes in one breath.",
      "Remember that the longest tube is the lowest note, and notes rise as the tubes get shorter.",
    ],
  },
  ocarina: {
    zn: "陶笛",
    en: "Ocarina",
    zh: [
      "陶土燒成的吹奏樂器，聲音圓潤溫柔，像鳥鳴。",
      "八個指孔，由左上到右下是 1 2 3 4 5 6 7 和高音 1。手指在孔上滑過可以連奏。",
      "真陶笛是用手指蓋孔，這裡改成點孔發音，所以不用管氣息。",
    ],
    e: [
      "A wind instrument made of fired clay. The sound is round and gentle, like a bird song.",
      "There are eight finger holes. From top left to bottom right they are 1 2 3 4 5 6 7 and high 1. Slide across the holes to play a run.",
      "A real ocarina is played by covering holes with your fingers. Here you tap a hole to sound it, so you do not need to worry about breath.",
    ],
  },
  accordion: {
    zn: "手風琴",
    en: "Accordion",
    zh: [
      "靠拉動風箱讓簧片發聲的樂器，常在民謠和舞曲中出現。",
      "畫面上是右手的八個琴鍵，由左到右是 1 到 7 和高音 1。上面的風箱和下面的按鈕只是造型。",
      "真正彈手風琴時，右手彈旋律、左手拉風箱按和弦，這裡只練右手的旋律。",
    ],
    e: [
      "An instrument that sounds reeds by pushing and pulling a bellows. It is common in folk songs and dance music.",
      "The screen shows the eight keys for the right hand, from left to right 1 to 7 and high 1. The bellows above and the buttons below are only for decoration.",
      "On a real accordion the right hand plays the melody while the left hand works the bellows and chords. Here you only practice the right-hand melody.",
    ],
  },
  harp: {
    zn: "箜篌",
    en: "Konghou",
    zh: [
      "中國古代的豎琴，在唐代很流行，聲音清澈柔美。",
      "十二根弦，弦越短音越高。手指由左向右滑過所有弦，就是刮奏。",
      "先找到最長的那根弦，它是最低音。",
    ],
    e: [
      "An ancient Chinese harp that was very popular in the Tang dynasty. The sound is clear and gentle.",
      "There are twelve strings, and shorter strings sound higher. Sliding a finger across all the strings from left to right is a glissando.",
      "Find the longest string first. It is the lowest note.",
    ],
  },
  koto: {
    zn: "日本箏",
    en: "Koto",
    zh: [
      "日本的傳統十三弦樂器，琴身平放，每根弦下有可移動的琴柱調音，聲音清亮。",
      "十三根弦橫放，由上到下依序是一到十，再來是斗、為、巾。第一弦是特殊的借音，和第五弦同為 D4；第二弦 G3 是全琴最低音，之後音由低到高，最內側的巾是最高的 A5。手指由上向下滑過所有弦，就是刮奏。",
      "音階是最經典的「平調子」，以 D 為主音：D、降E、G、A、降B。第二弦到第十三弦照 G、A、降B、D、降E 五個音反覆往上循環。五個音裡有半音，所以聽起來帶有日本傳統的幽玄、哀愁感。",
      "真琴每根弦下有可移動的琴柱，移動它就能改音高和調式。這裡固定為平調子。",
    ],
    e: [
      "A traditional 13-string Japanese instrument that lies flat. Movable bridges under each string set the pitch, and the sound is bright and clear.",
      "The thirteen strings go from one to ten, then To, I and Kin. String one is a special borrowed note, the same D4 as string five. String two (G3) is the lowest, and the pitch rises from there to the highest, Kin (A5). Sliding a finger down across all the strings is a glissando.",
      "The scale is the classic Hirajoshi tuning on D: D, E-flat, G, A, B-flat. Strings two to thirteen cycle upward through G, A, B-flat, D, E-flat. The half steps give it the wistful sound of traditional Japanese music.",
      "On a real koto each string has a movable bridge that changes its pitch and mode. Here it is fixed to Hirajoshi.",
    ],
  },
  gayageum: {
    zn: "伽倻琴",
    en: "Gayageum",
    zh: [
      "韓國最具代表性的傳統彈撥樂器，和中國古箏、日本箏同源，傳統款是十二條絲弦，音色柔和溫潤，帶有獨特的沙啞感。",
      "十二根弦，距離身體最遠的是第 1 弦（最低音），越靠近身體音越高，第 12 弦最高。手指滑過所有弦，就是刮奏。",
      "傳統款分兩種：正樂伽倻琴琴身寬大、弦距寬，用來演奏宮廷與文人雅樂；散調伽倻琴琴身較小、弦距較近，用來演奏節奏明快的民間獨奏曲「散調」，是現在最常見的款式。",
      "音階是韓國特有的五聲音階，沒有半音，多用四度與五度跳進。真琴靠移動弦下的人字形支架「雁足」調音，左手還會用按弦的顫音與滑音（弄弦）表現悲切與豪邁的韻味。現代另有 21、22、25 弦的改良款，其中 25 弦最主流。",
      "這裡用散調伽倻琴的標準定弦，第 1 到第 12 弦依序是 G3、C4、D4、G4、A4、C5、D5、E5、G5、A5、C6、D6（簡譜 5̣、1、2、5、6、1̇、2̇、3̇、5̇、6̇、1̈、2̈）。正樂伽倻琴多定在平調與界面調，音階近似宮調與羽調五聲音階。實際演出的基準音會依演奏者或合奏樂器微調，但各弦之間的音程關係不變。",
      "中、日、韓三種箏的比較：中國古箏現代標準 21 弦，琴碼叫雁柱，用五聲音階，最低音在第 1 弦，左手按音補齊 Fa 與 Si，並用滑音與揉弦，音色明亮清脆、餘音悠長。日本箏 13 弦，琴碼叫琴柱，用含半音的都節音階（陰旋法），最低音在第 2 弦（第 1 弦與第 5 弦同音），左手用「押手」推高半音或全音，音色古樸幽玄、內斂雅致。伽倻琴 12 弦，琴碼叫雁足，用散調、平調、界面調，以五聲為主，四度與五度跳進明顯，最低音在第 1 弦，左手用「弄弦」，按壓幅度極大、顫音很有戲劇張力，音色溫潤柔韌、帶有彈性與呼吸感。",
    ],
    e: [
      "The most representative traditional plucked instrument of Korea. It shares its origin with the Chinese guzheng and Japanese koto. The traditional version has twelve silk strings and a soft, warm tone with a slightly husky quality.",
      "There are twelve strings. String 1, the farthest from the player, is the lowest, and the pitch rises toward the body up to string 12. Sliding a finger across all the strings is a glissando.",
      "There are two traditional types. The jeongak gayageum is wide with wide string spacing, for court and scholar music. The sanjo gayageum is smaller with closer strings, for the lively folk solo form sanjo, and is the most common today.",
      "The scale is a Korean pentatonic scale with no semitones and many jumps of fourths and fifths. On a real instrument each string rests on a movable bridge called an anjok that sets the pitch, and the left hand adds vibrato and slides (nonghyeon) for the sorrowful, bold character. Modern versions have 21, 22 or 25 strings, and 25 is the most common.",
      "This uses the standard sanjo tuning. Strings 1 to 12 are G3, C4, D4, G4, A4, C5, D5, E5, G5, A5, C6 and D6. The jeongak gayageum is usually tuned to pyeongjo or gyemyeonjo, close to the gong and yu pentatonic modes. The reference pitch shifts a little with the player or ensemble, but the intervals between strings stay the same.",
      "Comparing the three East Asian zithers: the modern Chinese guzheng has 21 strings and movable bridges called yanzhu. It uses a pentatonic scale with the lowest note on string 1. The left hand presses strings to fill in Fa and Si and adds slides and vibrato, for a bright, clear, long-sustaining tone. The Japanese koto has 13 strings and bridges called ji. It uses the hirajoshi scale with semitones, and its lowest note is on string 2 (strings 1 and 5 share a pitch). The left hand pushes strings up a semitone or whole tone (oshide), for an ancient, subtle, elegant tone. The gayageum has 12 strings and bridges called anjok. It uses sanjo, pyeongjo and gyemyeonjo modes, mostly pentatonic with clear jumps of fourths and fifths, and its lowest note is on string 1. The left hand uses nonghyeon, a very wide press with dramatic vibrato, for a warm, supple tone with elasticity and breath.",
    ],
  },
  dizi: {
    zn: "笛子",
    en: "Dizi",
    zh: [
      "中國最普及的竹製橫笛，聲音明亮清脆，常見於民樂、戲曲和獨奏。",
      "八個按鍵由上到下是高音 1 到中音 1，越往下越低。手指在鍵上滑過可以連奏。",
      "真笛是六個孔，這裡為了方便練習簡化成八個鍵。笛子的特色是顫音和滑音，可以多練習連奏。",
    ],
    e: [
      "China's most common bamboo flute. The sound is bright and crisp, used in folk music, opera and solos.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom, getting lower as you go down. Slide across the keys to play a run.",
      "A real dizi has six holes, simplified here to eight keys for easier practice. The dizi is known for trills and slides, so practice running notes together.",
    ],
  },
  xiao: {
    zn: "簫",
    en: "Xiao",
    zh: [
      "中國的竹製豎吹樂器，聲音低沉柔和，適合安靜的曲子。",
      "八個按鍵由上到下是高音 1 到中音 1。真簫是按孔吹奏，這裡簡化成按鍵，手指滑過可以連奏。",
      "簫的氣息很長，練習時可以每個音停久一點，聽它慢慢消失。",
    ],
    e: [
      "A Chinese bamboo flute played vertically. The sound is low and soft, suited to quiet pieces.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom. A real xiao is played by covering holes, simplified here to keys. Slide across the keys to play a run.",
      "The xiao has long breaths. Hold each note a little longer and listen to it fade.",
    ],
  },
  suona: {
    zn: "嗩吶",
    en: "Suona",
    zh: [
      "中國的雙簧管樂器，聲音嘹亮，常用於婚喪喜慶和戲曲。",
      "八個按鍵由上到下是高音 1 到中音 1，下面的喇叭口是造型。手指滑過可以連奏。",
      "嗩吶音量很大，聽示範時可以把手機音量調低一點。",
    ],
    e: [
      "A Chinese double-reed instrument with a loud, piercing sound, used in celebrations, funerals and opera.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom. The bell at the bottom is only for decoration. Slide across the keys to play a run.",
      "The suona is very loud, so you may want to lower your phone volume when listening to the demo.",
    ],
  },
  sax: {
    zn: "薩克斯風",
    en: "Saxophone",
    zh: [
      "西洋的單簧管類樂器，金屬管身，聲音溫暖有磁性，爵士樂常用。",
      "八個按鍵由上到下是高音 1 到中音 1。手指滑過可以連奏。",
      "真薩克斯風的管身是彎的，這裡畫成直的方便按。",
    ],
    e: [
      "A Western single-reed instrument with a metal body. The sound is warm and rich, and it is common in jazz.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom. Slide across the keys to play a run.",
      "A real saxophone has a curved body. It is drawn straight here so it is easier to press.",
    ],
  },
  flute: {
    zn: "長笛",
    en: "Flute",
    zh: [
      "西洋的金屬橫笛，聲音明亮輕盈，是管弦樂團裡的高音主角。",
      "八個按鍵由上到下是高音 1 到中音 1。手指在鍵上滑過可以連奏。",
      "長笛適合輕快的曲子，可以選快一點的節奏練習。",
    ],
    e: [
      "A Western metal flute with a bright, light sound. It is a main high voice in the orchestra.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom. Slide across the keys to play a run.",
      "The flute suits lively pieces, so try practicing with a faster rhythm.",
    ],
  },
  clarinet: {
    zn: "單簧管",
    en: "Clarinet",
    zh: [
      "西洋的黑色木管樂器，聲音溫暖圓潤，音域很寬。",
      "八個按鍵由上到下是高音 1 到中音 1，下面的喇叭口是造型。手指在鍵上滑過可以連奏。",
      "單簧管的低音特別濃厚，高音比較尖亮。",
    ],
    e: [
      "A black Western woodwind with a warm, round sound and a very wide range.",
      "The eight keys go from high 1 at the top to middle 1 at the bottom. The bell at the bottom is only for decoration. Slide across the keys to play a run.",
      "The clarinet has a rich low register, while its high notes are sharper and brighter.",
    ],
  },
  shamisen: {
    zn: "三味線",
    en: "Shamisen",
    zh: [
      "日本的三弦樂器，用撥片彈奏，聲音清脆有力，常見於民謠和歌舞伎。",
      "三條弦由上到下，最左邊是空弦，往右每一格高半音。點格子就會彈出那個音。",
      "同一個音在不同弦上也找得到，選手指最順的位置。",
    ],
    e: [
      "A three-stringed Japanese instrument played with a plectrum. The sound is crisp and strong, common in folk songs and kabuki.",
      "Three strings from top to bottom. The leftmost is the open string, and each fret to the right is one semitone higher. Tap a fret to play that note.",
      "The same note can often be found on more than one string. Choose the position that feels easiest for your fingers.",
    ],
  },
  oud: {
    zn: "烏德琴",
    en: "Oud",
    zh: [
      "阿拉伯世界的梨形撥弦樂器，是琵琶和西洋魯特琴的祖先，聲音深沉圓潤。",
      "五條弦由上到下，往右音越高。真琴沒有品格，這裡為了方便練習，把指板分成十二格。",
      "真琴靠耳朵找音，這裡的格子幫你定位，聽習慣之後可以試著不看畫面。",
    ],
    e: [
      "A pear-shaped plucked instrument from the Arab world and an ancestor of the pipa and the lute. The sound is deep and round.",
      "Five strings from top to bottom, and notes get higher toward the right. A real oud has no frets, so the board is divided into twelve slots here for easier practice.",
      "On a real oud you find notes by ear. The slots help you find positions here, and once you are used to it you can try playing without looking.",
    ],
  },
  sitar: {
    zn: "西塔琴",
    en: "Sitar",
    zh: [
      "印度的長頸撥弦樂器，聲音有獨特的嗡嗡泛音，是印度古典音樂的代表。",
      "六條主弦由上到下，往右每一格高半音。點格子就會彈出那個音。",
      "真琴還有共鳴弦，這裡簡化為只彈主弦。",
    ],
    e: [
      "A long-necked plucked instrument from India with a distinctive buzzing overtone. It represents Indian classical music.",
      "Six main strings from top to bottom, and each fret to the right is one semitone higher. Tap a fret to play that note.",
      "A real sitar also has sympathetic strings. This is simplified to the main strings only.",
    ],
  },
  indian: {
    zn: "印度琴",
    en: "Sitar",
    zh: [
      "印度傳統的長頸撥弦樂器，琴身圓潤、雕飾華麗，聲音深沉悠遠。",
      "印度古典音階叫 Saptak（七音）：Sa=1、Re=2、Ga=3、Ma=4、Pa=5、Dha=6、Ni=7。Sa 和 Pa 固定不變，Re、Ga、Dha、Ni 可降半音，只有 Ma 可升半音，合起來一個八度共 12 個音。",
      "琴頸上由上到下排出 Sa 到高音 Sa 共 13 個音點（含降音與升音），越往下音越高。手指在音點上滑過可以連奏。",
      "真琴還有 11 到 13 根共鳴弦，依當天的拉格（Raga）預先調好，彈主弦時會跟著震動產生空靈迴音。這裡音色借用西塔琴，先慢慢點，聽習慣音高變化。",
      "拉格（Raga）是印度音樂組曲的方式：一個拉格只從 12 個音裡挑 5、6 或 7 個來用，上行（Aroha）和下行（Avaroha）用的音還可以不同。真琴的琴格是用線綁住、可以左右推動，換拉格時要手動調位置，並用推弦彈出半音之間的微分音（Shruti，一個八度細分 22 個微音），所以聽起來特別神祕而有感情。",
    ],
    e: [
      "Indian classical music uses the Saptak (seven notes): Sa=1, Re=2, Ga=3, Ma=4, Pa=5, Dha=6, Ni=7. Sa and Pa never change, Re, Ga, Dha and Ni can be lowered a semitone, and only Ma can be raised, giving 12 notes in an octave.",
      "Along the neck from top to bottom are 13 dots from Sa to high Sa, including the lowered and raised notes, and notes get higher toward the bottom. Slide a finger across the dots to play them in a row.",
      "A real instrument has 11 to 13 sympathetic strings tuned to the day's raga, which ring on their own when you pluck the main strings. The sound borrows the sitar tone here. Tap slowly at first to get used to the pitch changes.",
      "A raga is how Indian music builds a piece: it picks only 5, 6 or 7 of the 12 notes, and the notes going up (Aroha) can differ from those coming down (Avaroha). Real frets are tied on with thread and can slide, so players move them for each raga and bend strings to reach micro-tones between semitones (Shruti, 22 per octave), which gives the music its mysterious, expressive feel.",
    ],
  },
  trombone: {
    zn: "伸縮喇叭",
    en: "Trombone",
    zh: [
      "銅管樂器，靠拉動管子改變音高，聲音渾厚，常用在管弦樂與爵士樂。",
      "沿著右邊的拉管由上到下是高音 1 到中音 1，越往下音越低。",
      "真長號靠拉管的位置換音，這裡簡化成按點，手指滑過可以做出滑音的感覺。",
    ],
    e: [
      "A brass instrument whose pitch changes by moving a slide. The sound is full and warm, common in orchestras and jazz.",
      "Along the slide on the right, from top to bottom, are high 1 down to middle 1, and notes get lower toward the bottom.",
      "A real trombone changes notes by sliding the tube. Here it is simplified to dots, and sliding your finger gives a glissando feel.",
    ],
  },
  morin: {
    zn: "馬頭琴",
    en: "Morin khuur",
    zh: [
      "蒙古草原的拉弦樂器，琴頭雕成馬頭，聲音低沉蒼涼。",
      "只有兩條弦，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。",
      "點的時間久一點，比較像拉長音。",
    ],
    e: [
      "A bowed string instrument from the Mongolian steppe, with a scroll carved like a horse head. The sound is deep and desolate.",
      "It has only two strings, and the real instrument is bowed with no frets. Here the board is divided into twelve slots for tapping, with a bowed-string sound.",
      "Hold your tap a little longer to get a sustained feeling.",
    ],
  },
  pipa: {
    zn: "琵琶",
    en: "Pipa",
    zh: [
      "中國的彈撥樂器，已有兩千多年歷史，聲音清脆，能表現萬馬奔騰到細語低吟。",
      "四條弦由上到下，最左邊是空弦，往右每一格高半音。點格子彈出音，手指橫向滑過可以連奏，像琵琶的輪指。",
      "輪指是琵琶的招牌技巧，在同一條弦上滑過，就能體會連續彈奏的感覺。",
    ],
    e: [
      "A Chinese plucked instrument over two thousand years old. The sound is crisp and can range from galloping horses to soft whispers.",
      "Four strings from top to bottom. The leftmost is the open string, and each fret to the right is one semitone higher. Tap a fret to play, and slide across to play a run, like the pipa's rolling technique.",
      "The rolling technique is the pipa's signature. Slide along one string to feel the continuous rolling.",
    ],
  },
  yueqin: {
    zn: "月琴",
    en: "Yueqin",
    zh: [
      "中國的圓盤形撥弦樂器，琴身像滿月，聲音明亮短促，常用於京劇伴奏。",
      "兩條弦，格子比較寬，好點，往右每一格高半音。",
      "真月琴的弦是兩兩成對，這裡簡化為單弦。",
    ],
    e: [
      "A Chinese moon-shaped plucked instrument. The sound is bright and short, often used in Peking opera accompaniment.",
      "Two strings with wide frets that are easy to tap. Each fret to the right is one semitone higher.",
      "A real yueqin has strings in pairs. This is simplified to single strings.",
    ],
  },
  liuqin: {
    zn: "柳琴",
    en: "Liuqin",
    zh: [
      "中國的小型撥弦樂器，像小一號的琵琶，形狀像柳葉，聲音明亮清脆。",
      "四條弦由上到下，往右每一格高半音。",
      "柳琴音域偏高，在樂團裡常負責亮麗的旋律。",
    ],
    e: [
      "A small Chinese plucked instrument, like a smaller pipa shaped like a willow leaf. The sound is bright and crisp.",
      "Four strings from top to bottom, and each fret to the right is one semitone higher.",
      "The liuqin has a high range and often carries the bright melody in an ensemble.",
    ],
  },
  ruan: {
    zn: "中阮",
    en: "Zhongruan",
    zh: [
      "中國的圓形琴身撥弦樂器，聲音圓潤柔和，常為合奏提供中低音。",
      "四條弦由上到下，每條弦相差五度，往右每一格高半音。",
      "同一個音常在相鄰兩條弦上都找得到，可以多練習在弦與弦之間換位置。",
    ],
    e: [
      "A Chinese plucked instrument with a round body. The sound is round and soft, often providing the middle and low range in an ensemble.",
      "Four strings from top to bottom, each a fifth apart, and each fret to the right is one semitone higher.",
      "The same note can often be found on two neighboring strings, so practice moving between strings.",
    ],
  },
  erhu: {
    zn: "二胡",
    en: "Erhu",
    zh: [
      "中國最有代表性的拉弦樂器，只有兩條弦，聲音婉轉像人在唱歌。",
      "只有兩條弦，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。",
      "二胡的魅力在滑音，手指在格子上從低滑到高，體會它像歌唱的感覺。",
    ],
    e: [
      "China's most representative bowed instrument. It has only two strings and a voice-like, singing sound.",
      "Only two strings, and the real instrument is bowed with no frets. Here the board is divided into twelve slots for tapping, with a bowed-string sound.",
      "The charm of the erhu is in slides. Slide a finger from low to high across the slots to feel its singing quality.",
    ],
  },
  cello: {
    zn: "大提琴",
    en: "Cello",
    zh: [
      "提琴家族裡最像人聲的樂器，聲音低沉溫暖，常用來拉旋律的低音和抒情的主題。",
      "四條弦由上到下是 A D G C，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。畫面上的音位和其他樂器對齊，發出的聲音會自動降低一個八度。",
      "大提琴的音準全靠手指位置，這裡的格子幫你定位。手指橫向滑過格子，可以練習連貫的長音。",
    ],
    e: [
      "The most voice-like of the string family, with a deep, warm tone often used for rich melodies and bass lines.",
      "Four strings from top to bottom: A D G C. The real instrument is bowed with no frets. Here the board is divided into twelve slots for tapping, with a bowed-string sound. Positions line up with the other instruments on screen, and the sound is automatically played one octave lower.",
      "Cello pitch depends entirely on finger position. The slots help you find positions here. Slide a finger across the slots to practice smooth, sustained notes.",
    ],
  },
  violin: {
    zn: "小提琴",
    en: "Violin",
    zh: [
      "西洋弦樂之王，音域寬廣，聲音可以歌唱也可以激昂。",
      "四條弦由上到下是 E A D G，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。",
      "小提琴的音準全靠手指位置，這裡的格子幫你定位，也可以順便熟悉各條弦的音。",
    ],
    e: [
      "The king of Western strings, with a wide range. It can sing softly or play with passion.",
      "Four strings from top to bottom: E A D G. The real instrument is bowed with no frets. Here the board is divided into twelve slots for tapping, with a bowed-string sound.",
      "Violin pitch depends entirely on finger position. The slots help you find positions here and let you get to know each string.",
    ],
  },
  banjo: {
    zn: "班卓琴",
    en: "Banjo",
    zh: [
      "美國鄉村和藍草音樂的代表，圓形琴身蒙著皮膜，聲音清脆跳躍。",
      "五條弦，最上面是短短的第五弦。往右每一格高半音。",
      "第五弦比較短，是高音弦，練習時可以注意它的位置。",
    ],
    e: [
      "A symbol of American country and bluegrass music. The round body is covered with a skin head, and the sound is crisp and bouncy.",
      "Five strings, with the short fifth string at the top. Each fret to the right is one semitone higher.",
      "The fifth string is short and sounds high, so pay attention to where it is.",
    ],
  },
  mandolin: {
    zn: "曼陀林",
    en: "Mandolin",
    zh: [
      "西洋的小型撥弦樂器，聲音細緻明亮，像連續輕快的顫音。",
      "四條弦由上到下是 E A D G，和小提琴一樣。真琴是兩兩成對的雙弦，這裡簡化成單弦。",
      "曼陀林常用快速重複彈同一個音的技巧，可以在同一格連點幾下體會。",
    ],
    e: [
      "A small Western plucked instrument with a delicate, bright sound, like a fast, light trill.",
      "Four strings from top to bottom: E A D G, the same as the violin. A real mandolin has paired double strings, simplified here to single strings.",
      "The mandolin often uses fast repeated notes. Try tapping the same fret several times in a row to feel it.",
    ],
  },
  eguitar: {
    zn: "電吉他",
    en: "Electric guitar",
    zh: [
      "靠拾音器和音箱發聲的吉他，聲音可以乾淨也可以失真，是搖滾和流行音樂的主角。",
      "六條弦由上到下是 E B G D A E，最左邊是空弦，往右每一格高半音。",
      "這裡只做電吉他的音色，沒有失真等效果。",
    ],
    e: [
      "A guitar that sounds through pickups and an amplifier. It can sound clean or distorted, and is a lead voice in rock and pop.",
      "Six strings from top to bottom: E B G D A E. The leftmost is the open string, and each fret to the right is one semitone higher.",
      "Only the electric guitar tone is provided here. There are no effects such as distortion.",
    ],
  },
  ebass: {
    zn: "電貝斯",
    en: "Electric bass",
    zh: [
      "低音撥弦樂器，負責節奏和低音根基，聲音深沉。",
      "四條弦由上到下是 G D A E，往右每一格高半音。畫面上的音位和其他樂器對齊，發出的聲音會自動降低。",
      "先練習每小節的第一拍，貝斯的任務是讓整首歌穩定。",
    ],
    e: [
      "A low plucked instrument that provides the rhythm and the bass foundation. The sound is deep.",
      "Four strings from top to bottom: G D A E, and each fret to the right is one semitone higher. The positions on screen line up with other instruments, and the sound is automatically lowered.",
      "Start by practicing the first beat of each bar. The bass keeps the whole song steady.",
    ],
  },
  taisho: {
    zn: "大正琴",
    en: "Taishogoto",
    zh: [
      "大正時代日本發明的小型按鍵弦樂器，一手按鍵壓弦，一手撥弦。",
      "這裡簡化成八個鍵，由左到右是 1 到 7 和高音 1，手指滑過可以連奏。",
      "目前音色借用撥弦的曼陀林。",
    ],
    e: [
      "A small keyed string instrument invented in Japan in the Taisho era. One hand presses keys to stop the strings while the other plucks.",
      "Simplified here to eight keys, from left to right 1 to 7 and high 1. Slide across the keys to play a run.",
      "The sound currently borrows the plucked mandolin tone.",
    ],
  },
  danbau: {
    zn: "獨弦琴",
    en: "Dan bau",
    zh: [
      "越南的單弦樂器，只有一根弦，靠彎曲弦桿改變音高，聲音像人聲般滑動。",
      "這裡簡化成弦上的八個音點，由左到右是 1 到 7 和高音 1，手指沿著弦滑過就是滑音。",
      "真琴的音高是連續變化的，這裡是固定的八個點。",
    ],
    e: [
      "A Vietnamese one-string instrument. Bending a flexible rod changes the pitch, giving a voice-like sliding sound.",
      "Simplified here to eight note points on the string, from left to right 1 to 7 and high 1. Sliding a finger along the string plays a glide.",
      "On the real instrument the pitch changes continuously. Here there are eight fixed points.",
    ],
  },
  zheng: {
    zn: "古箏",
    en: "Guzheng",
    zh: [
      "中國的傳統彈撥樂器，大約有兩千多年歷史，聲音如流水般清澈。",
      "右邊撥弦彈奏，左邊按弦變音（幅度在古箏上方選）。指法：勾托單點、刮奏滑過多弦、搖指按住連彈、大撮同時彈低八度。",
      "先選勾托練習單音，再試刮奏。",
    ],
    e: [
      "A traditional Chinese plucked instrument over two thousand years old. The sound is clear like flowing water.",
      "Pluck the strings on the right and press strings on the left to bend the pitch (choose the amount above the guzheng). Techniques: single pluck, glissando across several strings, tremolo by holding, and an octave grab that plays a lower octave together.",
      "Start with the single pluck to practice single notes, then try the glissando.",
    ],
  },
  guqin: {
    zn: "古琴",
    en: "Guqin",
    zh: [
      "中國最古老的彈撥樂器之一，聲音古樸悠遠，是文人雅士的樂器。",
      "左手點弦左邊的定音點決定音高，右手在弦右邊撥弦。七根弦的空弦音不同，按得越往右音越高。指法有單彈、抹挑、輪指和泛音。",
      "「按住」是手放開就回到空弦，「鎖定」是點一下固定、再點一次取消，適合單手操作。",
    ],
    e: [
      "One of the oldest plucked instruments in China. The sound is ancient and far-reaching, the instrument of scholars.",
      "Press a pitch point on the left of a string with your left hand to choose the note, and pluck on the right with your right hand. The seven open strings differ in pitch, and pressing farther right gives a higher note. Techniques: single pluck, sweeping, rolling and harmonics.",
      "Hold means the pitch returns to the open string when you let go. Lock means tap once to fix it and tap again to release, which suits one-handed play.",
    ],
  },
  harmonica: {
    zn: "口琴",
    en: "Harmonica",
    zh: [
      "小巧的簧片樂器，吹氣和吸氣各發不同的音，隨身攜帶，藍調和民謠常用。",
      "十一個孔，上排是吹氣的音，下排是吸氣的音，由左到右從低音 1 一路到高高音 1。",
      "這是方便練習的簡化版，吹和吸的差別用上下兩排表示。",
    ],
    e: [
      "A small reed instrument where blowing and drawing give different notes. It is easy to carry and common in blues and folk.",
      "Eleven holes. The top row is the blow notes and the bottom row is the draw notes, from low 1 on the left all the way up to very high 1 on the right.",
      "This is a simplified practice version. The difference between blowing and drawing is shown as the top and bottom rows.",
    ],
  },
  ukulele: {
    zn: "烏克麗麗",
    en: "Ukulele",
    zh: [
      "夏威夷的小吉他，只有四條弦，聲音輕快明亮，很適合入門。",
      "四條弦由上到下是 A E C G，最左邊是空弦，往右每一格高半音。點格子就會彈出那個音。",
      "同一個音在不同弦上也找得到，選最順手的位置。",
    ],
    e: [
      "A small Hawaiian guitar with four strings. The sound is light and bright, and it is great for beginners.",
      "Four strings from top to bottom: A E C G. The leftmost is the open string, and each fret to the right is one semitone higher. Tap a fret to play that note.",
      "The same note can often be found on more than one string. Choose the position that feels easiest.",
    ],
  },
  guitar: {
    zn: "木吉他",
    en: "Acoustic guitar",
    zh: [
      "民謠和流行音樂最常見的撥弦樂器，聲音溫暖自然。",
      "六條弦由上到下是 E B G D A E，最左邊是空弦，往右每一格高半音。格子上的數字是簡譜音名，暗的格子是半音。",
      "先找中音 1 的位置，再往旁邊的格子延伸。",
    ],
    e: [
      "The most common plucked instrument in folk and pop music. The sound is warm and natural.",
      "Six strings from top to bottom: E B G D A E. The leftmost is the open string, and each fret to the right is one semitone higher. The numbers on the frets are the numbered-notation note names, and the darker frets are the semitones.",
      "Find middle 1 first, then extend to the neighboring frets.",
    ],
  },
};

export function instrumentHelp(
  kind: string,
  flags: { octave: boolean; accidental: boolean },
): { zh: HelpPage; en: HelpPage } {
  const entry = ENTRIES[kind] ?? ENTRIES.piano;

  const zhItems = [
    { h: "認識這個樂器", b: entry.zh[0] },
    { h: "怎麼彈", b: entry.zh[1] },
    { h: "練習提醒", b: entry.zh[2] },
  ];
  const enItems = [
    { h: "About this instrument", b: entry.e[0] },
    { h: "How to play", b: entry.e[1] },
    { h: "Practice tips", b: entry.e[2] },
  ];

  if (flags.octave || flags.accidental) {
    const zhParts: string[] = [];
    const enParts: string[] = [];
    if (flags.octave) {
      zhParts.push("這個樂器畫面上只有一個八度。要彈更低或更高的音，請一隻手按住「低音」或「高音」，另一隻手彈奏，放開就回到中音。");
      enParts.push("This instrument shows only one octave on screen. To play lower or higher notes, hold the Low or High button with one hand and play with the other. Let go to return to the middle octave.");
    }
    if (flags.accidental) {
      zhParts.push("樂譜出現升降音時，請按住 \u266D 或 \u266F 再彈，放開就恢復。");
      enParts.push("When the music has a sharp or a flat, hold \u266D or \u266F while you play. Let go to go back to normal.");
    }
    zhParts.push("變音的時候只發聲、不計入成績。");
    enParts.push("While a pitch change is held, the notes sound but are not scored.");
    zhItems.push({ h: "變音按鈕", b: zhParts.join("") });
    enItems.push({ h: "Pitch buttons", b: enParts.join(" ") });
  }

  return {
    zh: { title: `${entry.zn}練習說明`, items: zhItems },
    en: { title: `${entry.en} practice guide`, items: enItems },
  };
}
