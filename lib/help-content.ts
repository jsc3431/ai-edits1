export type HelpKey = "home" | "hub" | "editor" | "works" | "pinst" | "prhythm" | "voice" | "foley" | "admin";

export interface HelpPage {
  title: string;
  items: { h: string; b: string }[];
}

export const HELP_ZH: Record<HelpKey, HelpPage> = {
  home: {
    title: "登入與開始",
    items: [
      { h: "登入", b: "輸入 Pi 用戶名、電子郵箱與登入密碼（至少 8 個字元）。第一次使用需要再輸入一次密碼確認。三項都顯示「已完成」後，才能按「進入編輯」。" },
      { h: "了解更多", b: "往下滑可以看到 Pi 生態、開發宗旨、開發願景、加入會員的好處與如何開始使用。" },
      { h: "會員", b: "開發期間所有功能免費開放。上市後每月 1 π、每年 10 π，初次免費試用一週。" },
      { h: "語言", b: "右上角可以切換語言，支援 30 種以上。" },
    ],
  },
  hub: {
    title: "功能選單",
    items: [
      { h: "快速開始", b: "最上方的大按鈕可以直接選：我想彈奏練習、我想編一首歌、我想請 AI 幫我編、我想學爵士鼓。" },
      { h: "全部功能", b: "向上滑出選單，可以看到手工輸入、貼上曲譜、掃描匯入、AI 自動編輯、樂器演奏練習、節奏器敲打練習、語音歌聲錄製、情境配音蒐集和我的作品。" },
      { h: "新手導覽", b: "按「新手導覽」，用四個步驟快速認識怎麼開始、選樂器、加舞步節奏、播放與分享。" },
      { h: "返回", b: "進入各功能後，左上角的返回鍵可以回到這個選單。" },
      { h: "後台數據", b: "只有指定的管理員會看到「後台數據」。" },
    ],
  },
  editor: {
    title: "編輯樂曲",
    items: [
      { h: "輸入旋律", b: "用數字簡譜 1 到 7 寫旋律，可以標高音、低音，節奏快慢以音符下方的拍線為準。" },
      { h: "編輯方式", b: "可以手工輸入、貼上曲譜、掃描匯入，或請 AI 自動編輯。進來後都可以再手動微調。" },
      { h: "段落與路線", b: "樂曲分成前奏、主樂曲、間奏和結尾，可以安排每一段與播放順序。" },
      { h: "調性與拍號", b: "可選 C D E F G A B 主調，也可以升降半音，並設定拍號。" },
      { h: "樂器與節奏器", b: "每一條音軌都可以選不同樂器，分中國、西洋、中西合奏、打擊四種，再搭配節奏器與舞步節奏。" },
      { h: "多音軌", b: "最多十二條音軌，可以加入插音和情境配音，並調整音場與聲道。" },
      { h: "播放與儲存", b: "「整首播放」聽全曲，「單段播放」只聽選的段落。「儲存」放進我的作品，「分享連結」讓朋友查看，「匯出 MP3」存成聲音檔。" },
      { h: "分享連結", b: "別人打開分享連結只能查看與播放，不能修改你的作品。" },
    ],
  },
  works: {
    title: "我的作品",
    items: [
      { h: "範例曲", b: "點一首範例曲開啟，可以直接播放，也可以隨意修改，不會影響原本的範例。" },
      { h: "我的作品", b: "在編輯頁按「儲存」，作品就會出現在這裡，可以再編輯或刪除。" },
      { h: "備份", b: "按「備份全部作品」會把所有作品存成一個檔案，請把檔案放在安全的地方。" },
      { h: "還原", b: "換手機或重新安裝時，按「從備份檔還原」選擇備份檔。還原的作品會另外新增，不會蓋掉現有的。" },
    ],
  },
  pinst: {
    title: "樂器演奏練習",
    items: [
      { h: "選樂器", b: "最上方的按鈕可選鋼琴、揚琴、鐘琴、古箏（橫式）和古琴（橫式）。選古箏或古琴時，畫面會自動轉成橫式。" },
      { h: "選調", b: "可以選 12 個調。" },
      { h: "跟著練習", b: "選一首練習曲，按「先聽一遍」聽範例，再照著亮起的位置彈。答對會顯示「答對了」，答錯會告訴你目標音。" },
      { h: "舞步節奏", b: "可以加入舞步節奏當伴奏，並調整速度。不需要伴奏就選「不加舞步節奏」。" },
      { h: "滑撥連音", b: "手指在鋼琴鍵、揚琴弦或鐘琴鋼片上滑動，會依序發出連貫的滑撥音。只有第一下計入成績。" },
      { h: "古箏", b: "琴弦右邊撥弦彈奏，左邊按弦變音。指法有勾托、刮奏、搖指和大撮。" },
      { h: "古琴", b: "左手點弦左邊的定音點決定音高，右手在弦右邊撥弦。指法有單彈、抹挑、輪指和泛音。「按住」是手放開就回到空弦，「鎖定」是點一下固定、再點一次取消，適合單手操作。" },
      { h: "成績", b: "畫面下方會顯示答對、答錯和正確率。" },
    ],
  },
  prhythm: {
    title: "節奏器敲打練習",
    items: [
      { h: "敲打", b: "跟著亮起的鼓敲打。可以選不同的舞步節奏，也可以選「不加舞步節奏」自由敲打。" },
      { h: "播放與伴奏", b: "按「播放節奏」開始，「暫停節奏」停止。可以開關伴奏聲。" },
      { h: "速度與校準", b: "「速度」調整快慢。如果覺得敲的總是慢半拍，可以用「敲擊校準」補償，它只會影響計分。" },
      { h: "排列方式", b: "可以切換直式或橫式。橫式時按「自由佈置樂器」，可以拖動每個樂器的位置並調整大小，再按「完成佈置」回到敲打。" },
      { h: "成績", b: "「準拍」是敲在節拍上，「偏離」是離節拍太遠。" },
      { h: "爵士鼓", b: "從選單的「我想學爵士鼓」進入，會先從搖滾節奏開始。" },
    ],
  },
  voice: {
    title: "語音歌聲錄製",
    items: [
      { h: "開始錄製", b: "選一首作品，按「開始伴奏並錄製」。約 1 秒後伴奏出聲，歌詞會跟著節拍亮起。" },
      { h: "戴耳機", b: "建議戴耳機，避免麥克風收進伴奏。" },
      { h: "伴奏選項", b: "可以開啟「消去主旋律」只留伴奏，也可以加上節拍器。" },
      { h: "麥克風", b: "第一次需要允許麥克風權限。插入外接麥克風後按「重新偵測」。可以開關降低環境雜音與消除回音。" },
      { h: "儲存", b: "錄完可以試聽，再儲存或分享。若裝置不支援直接分享，請先儲存，再從檔案分享出去。" },
    ],
  },
  foley: {
    title: "情境配音蒐集",
    items: [
      { h: "蒐集聲音", b: "可以用麥克風錄下身邊的聲音，也可以選手機裡的聲音檔，例如 mp3、m4a、wav。" },
      { h: "剪成想要的長度", b: "載入後可以剪輯，只留下要的那一段。" },
      { h: "命名與分類", b: "為聲音取名，選擇類別，也可以輸入新的類別，再按「加入收藏」。" },
      { h: "使用", b: "收藏的聲音，可在編輯頁的插音軌或情境配音中選用。" },
      { h: "麥克風", b: "錄音需要允許麥克風權限。" },
    ],
  },
  admin: {
    title: "後台數據",
    items: [
      { h: "數據總覽", b: "顯示作品數、AI 使用次數、掃描次數、匯出次數，以及近期每日活躍。" },
      { h: "使用排行", b: "可以看樂器與節奏器的使用排行。" },
      { h: "管理員", b: "列出永久免費的指定管理員。這個頁面只有管理員看得到。" },
    ],
  },
};

export const HELP_EN: Record<HelpKey, HelpPage> = {
  home: {
    title: "Signing in and getting started",
    items: [
      { h: "Sign in", b: "Enter your Pi username, email and password (at least 8 characters). The first time, type the password a second time to confirm. Enter Editor becomes available once all three show Done." },
      { h: "Learn more", b: "Scroll down to read about the Pi ecosystem, our purpose and vision, membership benefits and how to start." },
      { h: "Membership", b: "Everything is free during development. After launch it is 1 π per month or 10 π per year, with a one-week free trial." },
      { h: "Language", b: "Use the language menu at the top right. More than 30 languages are supported." },
    ],
  },
  hub: {
    title: "Feature menu",
    items: [
      { h: "Quick start", b: "The big buttons at the top let you jump in: practice playing, write a song, let AI arrange for me, or learn drums." },
      { h: "All features", b: "Slide the menu up to see manual entry, paste score, scan import, AI auto-arrange, instrument practice, rhythm tapping practice, vocal recording, sound collection and My works." },
      { h: "Quick tour", b: "Tap Quick tour for a four-step introduction to starting, choosing instruments, adding a dance rhythm, playing and sharing." },
      { h: "Back", b: "Inside any feature, the back arrow at the top left brings you back to this menu." },
      { h: "Admin dashboard", b: "Only designated admins see the Admin dashboard." },
    ],
  },
  editor: {
    title: "Editing a song",
    items: [
      { h: "Entering a melody", b: "Write the melody with numbered notation 1 to 7. You can mark high and low notes, and the beat lines under the notes set the rhythm." },
      { h: "Ways to edit", b: "Type by hand, paste a score, scan one in, or let AI arrange it. You can fine-tune everything by hand afterwards." },
      { h: "Sections and route", b: "A song has an intro, main part, interlude and ending. You can arrange each section and the play order." },
      { h: "Key and time", b: "Choose a key from C D E F G A B, raise or lower by a semitone, and set the time signature." },
      { h: "Instruments and rhythm", b: "Every track can use a different instrument: Chinese, Western, mixed ensemble or percussion. Add a rhythm box and a dance rhythm too." },
      { h: "Multiple tracks", b: "Up to twelve tracks, with inserted sounds and scene dubbing. You can also adjust the sound field and channels." },
      { h: "Play and save", b: "Play all plays the whole song and Play section plays only the chosen section. Save puts it in My works, Share link lets friends view it, and Export MP3 saves an audio file." },
      { h: "Share link", b: "People who open a share link can only view and play. They cannot change your work." },
    ],
  },
  works: {
    title: "My works",
    items: [
      { h: "Sample songs", b: "Tap a sample to open it. You can play it right away or change it freely; the original sample stays untouched." },
      { h: "My works", b: "Press Save in the editor and your work appears here. You can edit or delete it." },
      { h: "Back up", b: "Back up all works saves everything into one file. Keep that file somewhere safe." },
      { h: "Restore", b: "When you change phones or reinstall, choose Restore from file and pick your backup. Restored works are added as new ones and never overwrite what you have." },
    ],
  },
  pinst: {
    title: "Instrument practice",
    items: [
      { h: "Choose an instrument", b: "The buttons at the top offer piano, yangqin, glockenspiel, guzheng (horizontal) and guqin (horizontal). Choosing guzheng or guqin turns the screen horizontal automatically." },
      { h: "Choose a key", b: "You can pick from 12 keys." },
      { h: "Practice along", b: "Pick a tune, press Listen first to hear it, then play the lit positions. A right note shows Correct, and a wrong one tells you the target." },
      { h: "Dance rhythm", b: "Add a dance rhythm as backing and set its speed. Choose No dance rhythm if you do not need it." },
      { h: "Glissando", b: "Slide your finger across piano keys, yangqin strings or glockenspiel bars to sound them in order. Only the first touch counts for your score." },
      { h: "Guzheng", b: "Pluck on the right side of each string; press on the left side to bend the pitch. Techniques are single pluck, glissando, tremolo and double-octave." },
      { h: "Guqin", b: "Touch a pitch point on the left of a string with your left hand, then pluck on the right. Techniques are single pluck, sweep, tremolo and harmonics. Hold keeps the pitch only while your finger is down; Lock fixes it with one tap and releases on the next, handy for one-handed play." },
      { h: "Score", b: "The bottom of the screen shows correct, wrong and accuracy." },
    ],
  },
  prhythm: {
    title: "Rhythm tapping practice",
    items: [
      { h: "Tapping", b: "Tap the drums as they light up. Pick a dance rhythm, or choose No dance rhythm for free play." },
      { h: "Play and backing", b: "Press Play rhythm to start and Pause rhythm to stop. You can turn the backing sound on or off." },
      { h: "Speed and calibration", b: "Speed changes the tempo. If your taps always feel half a beat late, use Tap calibration to compensate. It only affects the score." },
      { h: "Layout", b: "Switch between vertical and horizontal. In horizontal, press Free layout to drag each instrument and resize it, then press Done to return to tapping." },
      { h: "Score", b: "On beat means you tapped on the beat; off beat means you were too far from it." },
      { h: "Drums", b: "Starting from I want to learn drums in the menu begins with a rock beat." },
    ],
  },
  voice: {
    title: "Vocal recording",
    items: [
      { h: "Start recording", b: "Pick a work and press Start backing and record. The backing starts after about one second and the lyrics light up with the beat." },
      { h: "Use headphones", b: "Headphones are recommended so the microphone does not pick up the backing." },
      { h: "Backing options", b: "Turn on Remove melody to keep only the accompaniment, or add a metronome." },
      { h: "Microphone", b: "The first time, allow microphone access. After plugging in an external microphone, press Detect again. You can switch noise reduction and echo cancellation on or off." },
      { h: "Save", b: "After recording you can listen back, then save or share. If sharing is not supported, save first and share from the file." },
    ],
  },
  foley: {
    title: "Sound collection",
    items: [
      { h: "Collect sounds", b: "Record sounds around you with the microphone, or choose a sound file from your phone, such as mp3, m4a or wav." },
      { h: "Trim to length", b: "After loading, trim the clip to keep only the part you want." },
      { h: "Name and category", b: "Give the sound a name, choose a category (or type a new one), then press Add to collection." },
      { h: "Using them", b: "Saved sounds can be chosen in the editor for inserted tracks and scene dubbing." },
      { h: "Microphone", b: "Recording needs microphone permission." },
    ],
  },
  admin: {
    title: "Admin dashboard",
    items: [
      { h: "Overview", b: "Shows the number of works, AI uses, scans and exports, plus recent daily activity." },
      { h: "Usage rankings", b: "See which instruments and rhythms are used most." },
      { h: "Admins", b: "Lists the designated admins who are free forever. Only admins can see this page." },
    ],
  },
};

export function flattenHelp(page: HelpPage): Record<string, string> {
  const out: Record<string, string> = { title: page.title };
  page.items.forEach((it, i) => {
    out[`h${i}`] = it.h;
    out[`b${i}`] = it.b;
  });
  return out;
}

export function mergeHelp(base: HelpPage, flat: Record<string, string> | undefined): HelpPage {
  if (!flat) return base;
  return {
    title: flat.title || base.title,
    items: base.items.map((it, i) => ({ h: flat[`h${i}`] || it.h, b: flat[`b${i}`] || it.b })),
  };
}
