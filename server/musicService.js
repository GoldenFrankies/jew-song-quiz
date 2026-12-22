import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '..', 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'songs-cache.json');

// Thai <-> English alias groups so typing "โลโซ" finds "Loso", "บอดี้สแลม" finds "Bodyslam", etc.
export const ARTIST_ALIAS_GROUPS = [
  ['loso', 'โลโซ', 'เสก โลโซ', 'เสกโลโซ'],
  ['bodyslam', 'บอดี้สแลม', 'บอดีสแลม'],
  ['potato', 'โปเตโต้', 'โปเตโต'],
  ['cocktail', 'ค็อกเทล', 'คอกเทล'],
  ['silly fools', 'ซิลลี่ฟูลส์', 'ซิลลี่ ฟูลส์', 'ซิลลี่'],
  ['mirrr', 'เมอร์', 'มิเรอร์', 'เมอ'],
  ['blvckheart', 'แบล็คฮาร์ท', 'แบล็กฮาร์ท', 'แบลคฮาร์ท'],
  ['three man down', 'ทรีแมนดาวน์', 'ทรี แมน ดาวน์', 'ทรีแมนดาว'],
  ['tilly birds', 'ทิลลี่เบิร์ด', 'ทิลลี่ เบิร์ด', 'ทิลลี่'],
  ['bowkylion', 'โบกี้ไลอ้อน', 'โบกี้ ไลอ้อน', 'โบกี้'],
  ['jeff satur', 'เจฟ ซาเตอร์', 'เจฟซาเตอร์', 'เจฟ'],
  ['nont tanont', 'นนท์ ธนนท์', 'นนท์ธนนท์', 'นนท์'],
  ['ink waruntorn', 'อิ้งค์ วรันธร', 'อิ้งค์วรันธร', 'อิ้งค์', 'อิ๊งค์'],
  ['pun', 'ปัน'],
  ['only monday', 'โอนลี่มันเดย์', 'โอนลี่ มันเดย์'],
  ['fellow fellow', 'เฟลโล่ เฟลโล่', 'เฟลโล่'],
  ['bus', 'bus because of you i shine', 'บัส'],
  ['4eve', 'โฟร์อีฟ', 'โฟอีฟ'],
  ['proxie', 'พร็อกซี่', 'พรอกซี่'],
  ['pixxie', 'พิกซี่', 'พิกซี'],
  ['billkin', 'บิวกิ้น', 'บิวกิน'],
  ['pp krit', 'พีพี กฤษฏ์', 'พีพีกฤษฏ์', 'พีพี'],
  ['nunew', 'นุนิว'],
  ['polycat', 'โพลีแคท', 'โพลีแคต'],
  ['paper planes', 'เปเปอร์เพลน', 'เปเปอร์ เพลน', 'เปเปอร์เพลนส์'],
  ['taitosmith', 'ไททศมิตร', 'ไททศ'],
  ['the toys', 'เดอะทอยส์', 'เดอะ ทอยส์', 'เดอะทอย'],
  ['urboytj', 'ยัวร์บอยทีเจ', 'ทีเจ'],
  ['milli', 'มิลลิ', 'มิลลี่'],
  ['youngohm', 'ยังโอม'],
  ['zom marie', 'ส้ม มารี', 'ส้มมารี'],
  ['violette wautier', 'วี วิโอเลต', 'วิโอเลต'],
  ['dept', 'เดปท์', 'เดป'],
  ['safeplanet', 'เซฟแพลนเน็ต', 'เซฟแพลนเนต'],
  ['anatomy rabbit', 'อนาโตมี่แรบบิท', 'อนาโตมี่ แรบบิท'],
  ['whal & dolph', 'วาฬแอนด์ดอล์ฟ', 'วาฬ แอนด์ ดอล์ฟ'],
  ['scrubb', 'สครับบ', 'สครับบ์', 'สครับ'],
  ['getsunova', 'เก็ตสึโนว่า', 'เก็ตสึโนวา'],
  ['room39', 'รูม39', 'รูม 39'],
  ['stamp', 'แสตมป์', 'แสตมป์ อภิวัชร์'],
  ['singto numchok', 'สิงโต นำโชค', 'สิงโตนำโชค', 'สิงโต'],
  ['atom chanakan', 'อะตอม ชนกันต์', 'อะตอมชนกันต์', 'อะตอม'],
  ['season five', 'ซีซั่นไฟว์', 'ซีซั่น ไฟว์'],
  ['klear', 'เคลียร์', 'เคลีย'],
  ['big ass', 'บิ๊กแอส', 'บิ๊ก แอส', 'บิกแอส'],
  ['labanoon', 'ลาบานูน'],
  ['paradox', 'พาราด็อกซ์', 'พาราดอกซ์'],
  ['slot machine', 'สล็อตแมชชีน', 'สล็อต แมชชีน'],
  ['mild', 'มายด์', 'มาย'],
  ['lipta', 'ลิปตา', 'ลิปต้า'],
  ['tattoo colour', 'แทททูคัลเลอร์', 'แทททู คัลเลอร์', 'แทททู'],
  ['25hours', 'ทเวนตี้ไฟว์อาวส์', '25 อาวส์'],
  ['musketeers', 'มัสคีเทียร์', 'มัสคีเทียร์ส'],
  ['lomosonic', 'โลโมโซนิก', 'โลโมโซนิค'],
  ['num kala', 'หนุ่ม กะลา', 'หนุ่มกะลา', 'กะลา'],
  ['endorphine', 'da endorphine', 'ดา เอ็นโดรฟิน', 'เอ็นโดรฟิน'],
  ['palmy', 'ปาล์มมี่', 'ปามมี่'],
  ['lula', 'ลุลา'],
  ['clash', 'แคลช'],
  ['modern dog', 'โมเดิร์นด็อก', 'โมเดิร์น ด็อก', 'โมเดิร์นดอก'],
  ['groove riders', 'กรู๊ฟไรเดอร์ส', 'กรู๊ฟ ไรเดอร์ส'],
  ['pause', 'พอส'],
  ['bird thongchai', 'เบิร์ด ธงไชย', 'พี่เบิร์ด', 'เบิร์ด'],
  ['asanee wasan', 'อัสนี วสันต์', 'อัสนี-วสันต์', 'อัสนี'],
  ['d2b', 'ดีทูบี'],
  ['joey phuwasit', 'โจอี้ ภูวศิษฐ์', 'โจอี้ภูวศิษฐ์', 'โจอี้'],
  ['purpeech', 'เพอร์พีช'],
  ['serious bacon', 'ซีเรียสเบคอน', 'ซีเรียส เบคอน'],
  ['no one else', 'โนวันเอลส์'],
  ['patrickananda', 'แพทริคอนันดา'],
  ['d gerrard', 'ดี เจอร์ราร์ด', 'ดีเจอร์ราร์ด'],
  ['hybs', 'ไฮบ์ส'],
  ['phum viphurit', 'ภูมิ วิภูริศ', 'ภูมิวิภูริศ'],
  ['bruno mars', 'บรูโน่ มาร์ส', 'บรูโน่'],
  ['taylor swift', 'เทย์เลอร์ สวิฟต์', 'เทย์เลอร์'],
  ['the weeknd', 'เดอะวีกเอนด์', 'เดอะ วีกเอนด์'],
  ['billie eilish', 'บิลลี่ ไอลิช', 'บิลลี่'],
  ['rosé', 'rose', 'โรเซ่'],
  ['lisa', 'ลิซ่า'],
  ['jennie', 'เจนนี่'],
  ['newjeans', 'นิวจีนส์', 'นิวจีน'],
  ['blackpink', 'แบล็คพิงค์', 'แบล็กพิงก์'],
  ['bts', 'บีทีเอส'],
  ['yented', 'เยนเต็ด', 'เยนเตด', 'yenten'],
  ['wanyai', 'แว่นใหญ่', 'แวนใหญ่'],
  ['maiyarap', 'ไมยราพ', 'ไมยราบ'],
  ['badmixy', 'แบดมิกซี่', 'แบดมิกซี', 'มิกซ์ เฉลิมศรี'],
  ['lazyloxy', 'เลซี่ล็อกซี่', 'เลซี่'],
  ['f.hero', 'ฟักกลิ้งฮีโร่', 'เอฟฮีโร่'],
  ['first anuwat', 'เฟิร์ส อนุวัฒน์', 'เฟิร์สอนุวัฒน์'],
  ['ponchet', 'พอนเชต', 'พลเชษฐ์'],
  ['pop pongkool', 'ป๊อบ ปองกูล', 'ป๊อบปองกูล', 'ป๊อป ปองกูล'],
  ['oat pramote', 'โอ๊ต ปราโมทย์', 'โอ๊ตปราโมทย์'],
  ['four-mod', 'โฟร์ มด', 'โฟร์มด'],
  ['k-otic', 'เคโอติก', 'เคโอติค'],
  ['faye fang kaew', 'เฟย์ ฟาง แก้ว', 'เฟย์ฟางแก้ว', 'ffk'],
  ['waii', 'หวาย'],
  ['3.2.1', 'ทรีทูวัน', '321'],
  ['kamikaze', 'กามิกาเซ่', 'กามิกาเซ'],
  ['saran', 'sarun', 'สรัล', 'ซารัน'],
  ['sprite', 'สไปรท์', 'สไปร์ท'],
  ['guygeegee', 'กายจีจี', 'กาย จีจี'],
  ['gavin:d', 'gavind', 'กวิน', 'กวินท์'],
  ['nicecnx', 'ไนซ์ซีเอ็นเอ็กซ์', 'ไนซ์'],
  ['1mill', 'วันมิลล์', 'วันมิล'],
  ['fiixd', 'ฟิกซ์'],
  ['p-hot', 'พีฮอต'],
  ['rachyo', 'รัชโย'],
  ['slapkiss', 'สแลปคิส', 'สแลปคิสส์'],
  ['freehand', 'ฟรีแฮนด์'],
  ['television off', 'เทเลวิชั่นออฟ'],
  ['moving and cut', 'มูฟวิ่งแอนด์คัท'],
  ['lykn', 'ไลแคน'],
  ['atlas', 'แอทลาส'],
  ['perses', 'เพอร์เซส'],
  ['dice', 'ไดซ์'],
  ['bamm', 'แบม'],
  ['etc.', 'อีทีซี'],
  ['jetset\'er', 'เจ็ตเซ็ตเตอร์', 'เจ็ทเซ็ทเตอร์'],
  ['instinct', 'อินสติงต์'],
  ['retrospect', 'เรโทรสเปกต์', 'เรโทรสเปค'],
  ['new jiew', 'นิว จิ๋ว', 'นิวจิ๋ว'],
  ['wan thanakrit', 'ว่าน ธนกฤต', 'ว่านธนกฤต', 'ว่าน'],
  ['boy peacemaker', 'บอย พีซเมกเกอร์', 'บอยพีซเมกเกอร์', 'บอย peacemaker', 'peacemaker', 'พีซเมกเกอร์'],
  ['aof pongsak', 'อ๊อฟ ปองศักดิ์', 'อ๊อฟปองศักดิ์', 'อ๊อฟ'],
  ['pang nakarin', 'ป้าง นครินทร์', 'ป้างนครินทร์', 'ป้าง'],
  ['calories blah blah', 'แคลอรี่ส์ บลาห์ บลาห์', 'แคลอรี่ส์'],
  ['tor saksit', 'โต๋ ศักดิ์สิทธิ์', 'โต๋ศักดิ์สิทธิ์', 'โต๋'],
  ['ben chalatit', 'เบน ชลาทิศ', 'เบนชลาทิศ'],
  ['gun napat', 'กัน นภัทร', 'กันนภัทร'],
  ['bie sukrit', 'บี้ สุกฤษฎิ์', 'บี้สุกฤษฎิ์', 'บี้ เดอะสตาร์'],
  ['ice sarunyu', 'ไอซ์ ศรัณยู', 'ไอซ์ศรัณยู'],
  ['rose sirintip', 'โรส ศิรินทิพย์', 'โรสศิรินทิพย์'],
  ['punch', 'พั้นช์', 'พั้นช์ วรกาญจน์'],
  ['parn thanaporn', 'ปาน ธนพร', 'ปานธนพร'],
  ['palapon', 'พลพล'],
  ['lydia', 'ลิเดีย', 'ลิเดีย ศรัณย์รัชต์'],
  ['kong huayrai', 'ก้อง ห้วยไร่', 'ก้องห้วยไร่', 'ก้อง'],
  ['มนต์แคน แก่นคูน', 'monkaen', 'มนต์แคน'],
  ['ไผ่ พงศธร', 'phai phongsathon', 'ไผ่พงศธร'],
  ['เบิ้ล ปทุมราช', 'ble patumrach', 'เบิ้ลปทุมราช'],
  ['ลำไย ไหทองคำ', 'lamyai', 'ลำไย'],
  ['แซ็ค ชุมแพ', 'zack chumpae', 'แซ็คชุมแพ'],
  ['ตั๊กแตน ชลดา', 'takkatan', 'ตั๊กแตน'],
  ['ต่าย อรทัย', 'tai orathai', 'ต่ายอรทัย'],
  ['ศาล สานศิลป์', 'san sansin', 'ศาลสานศิลป์'],
];

export const SONG_ALIAS_GROUPS = [
  ['kryptonite', 'คริปโตไนท์', 'คริปโตไนต์', 'คริปโตไน'],
  ['day one', 'เดย์วัน', 'เดวัน'],
  ['airdrop', 'แอร์ดรอป', 'แอดรอป'],
  ['ghost', 'โกสต์', 'โกส', 'ซ่อนไม่หา', 'ซ่อน(ไม่)หา'],
  ['stay', 'สเตย์', 'สเต'],
  ['fire boy', 'ไฟร์บอย', 'ไฟเยอร์บอย', 'ไฟบอย'],
  ['galaxy', 'แกแล็กซี่', 'กาแล็กซี่', 'แกแลกซี่', 'กาแลกซี่'],
  ['ride', 'ไรด์', 'ไร'],
  ['dancing with my phone', 'แดนซิ่งวิทมายโฟน'],
  ['lover boy', 'เลิฟเวอร์บอย', 'เลิฟเวอบอย'],
  ['unloveable', 'อันเลิฟเอเบิล', 'อันเลิฟ'],
  ['test me', 'เทสต์มี', 'เทสมี'],
  ['liar', 'ไลเออร์', 'ไลเออ'],
  ['watch your step', 'วอทช์ยัวร์สเต็ป'],
  ['because of you, i shine', 'บีคอสออฟยู'],
  ['นิโคติน', 'nicotine'],
  ['ดอกไม้ไฟ', 'firework'],
  ['คิดแต่ไม่ถึง', 'คิด(แต่ไม่)ถึง', 'same page'],
  ['เพื่อนเล่นไม่เล่นเพื่อน', 'just being friendly'],
  ['ลืมไปแล้วว่าลืมยังไง', 'fade'],
  ['ซ่อนไม่หา', 'ซ่อน(ไม่)หา'],
  ['วาดไว้', 'recall'],
  ['โต๊ะริม', 'melt'],
  ['ดาวหางฮัลเลย์', 'halleys comet', 'ฮัลเลย์'],
  ['ทรงอย่างแบด', 'bad boy', 'แบดบอย'],
  ['กีดกัน', 'skyline'],
  ['พบกันใหม่', 'พบกันใหม่?', 'so long'],
  ['วัดปะหล่ะ', 'วัดปะหล่ะ?', 'วัดปะละ'],
  ['นะหน้าทอง', 'na na thong'],
  ['ฝนตกไหม', 'fontokmai'],
  ['ซ่อนกลิ่น', 'sorn klin'],
  ['แสงสุดท้าย', 'saeng sudtai'],
  ['คุกเข่า', 'kuk kao'],
  ['ความเชื่อ', 'kwam chuea'],
  ['สายตาหลอกกันไม่ได้', 'eyes dont lie'],
  ['ไม่ได้ตั้งตัว', 'without goodbye'],
  ['ไม่โทรไปแล้ว', 'last call', 'ลาสคอล'],
  ['ขึ้นใจ', '3am call'],
  ['เจ้าของที่', 'my favorite'],
  ['ไม่รู้ดิ', 'keep it low key'],
  ['dejayou', 'เดจายู'],
];

function stripPunctuation(str = '') {
  return str
    .toLowerCase()
    .replace(/[()\[\]{}?!.,'"\-_/\\&+~@#$%^*:;<>]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

export function expandQueryAliases(rawQuery = '') {
  const qLower = rawQuery.trim().toLowerCase();
  if (!qLower) return [];
  const qCompact = stripPunctuation(qLower);
  const terms = new Set([qLower]);
  if (qCompact && qCompact !== qLower) terms.add(qCompact);

  for (const group of [...ARTIST_ALIAS_GROUPS, ...SONG_ALIAS_GROUPS]) {
    const matched = group.some((alias) => {
      const ac = stripPunctuation(alias);
      return ac === qCompact || (qCompact.length >= 2 && ac.startsWith(qCompact)) || (ac.length >= 3 && qCompact.includes(ac));
    });
    if (matched) {
      terms.add(group[0]);
      for (const alias of group) terms.add(alias);
    }
  }
  return Array.from(terms);
}

export function resolveCanonicalArtist(artistName = '') {
  const qCompact = artistName.trim().toLowerCase().replace(/\s+/g, '');
  for (const group of ARTIST_ALIAS_GROUPS) {
    if (group.some((alias) => alias.replace(/\s+/g, '') === qCompact)) {
      return group[0];
    }
  }
  return artistName.trim();
}

export const MEGA_HITS_LIST = [
  // ยุคใหม่ฮิตถล่มทลาย (2020s)
  { title: 'นิโคติน', artist: 'Mirrr' },
  { title: 'ดอกไม้ไฟ', artist: 'Mirrr' },
  { title: 'ขึ้นใจ', artist: 'Mirrr' },
  { title: 'เจ้าของที่', artist: 'Mirrr' },
  { title: 'ไม่ได้ตั้งตัว', artist: 'BLVCKHEART' },
  { title: 'ไม่โทรไปแล้ว', artist: 'BLVCKHEART' },
  { title: 'ฝนตกไหม', artist: 'Three Man Down' },
  { title: 'ฝันถึงแฟนเก่า', artist: 'Three Man Down' },
  { title: 'ข้างกัน', artist: 'Three Man Down' },
  { title: 'ถ้าเธอรักฉันจริง', artist: 'Three Man Down' },
  { title: 'คิด(แต่ไม่)ถึง', artist: 'Tilly Birds' },
  { title: 'เพื่อนเล่นไม่เล่นเพื่อน', artist: 'Tilly Birds' },
  { title: 'ลืมไปแล้วว่าลืมยังไง', artist: 'Jeff Satur' },
  { title: 'ซ่อน(ไม่)หา', artist: 'Jeff Satur' },
  { title: 'วาดไว้', artist: 'BOWKYLION' },
  { title: 'ลงใจ', artist: 'BOWKYLION' },
  { title: 'โต๊ะริม', artist: 'NONT TANONT' },
  { title: 'พิง', artist: 'NONT TANONT' },
  { title: 'รักแรก', artist: 'NONT TANONT' },
  { title: 'สายตาหลอกกันไม่ได้', artist: 'INK WARUNTORN' },
  { title: 'ดีใจด้วยนะ', artist: 'INK WARUNTORN' },
  { title: 'Kryptonite', artist: 'PUN' },
  { title: 'DAY ONE', artist: 'PUN' },
  { title: 'ได้แต่นึกถึง', artist: 'Only Monday' },
  { title: 'บรรยากาศ', artist: 'Only Monday' },
  { title: 'ดาวหางฮัลเลย์', artist: 'Fellow Fellow' },
  { title: 'วัดปะหล่ะ', artist: '4EVE' },
  { title: 'คนไม่คุย', artist: 'PROXIE' },
  { title: 'Because of You, I Shine', artist: 'BUS' },
  { title: 'ทรงอย่างแบด', artist: 'Paper Planes' },
  { title: 'เสแสร้ง', artist: 'Paper Planes' },
  { title: 'นะหน้าทอง', artist: 'Joey Phuwasit' },
  { title: 'กีดกัน', artist: 'Billkin' },
  { title: 'ชอบตัวเองตอนอยู่กับเธอ', artist: 'Billkin' },
  { title: 'Fire Boy', artist: 'PP Krit' },
  { title: 'พบกันใหม่', artist: 'Polycat' },
  { title: 'อาวรณ์', artist: 'Polycat' },
  { title: 'เวลาเธอยิ้ม', artist: 'Polycat' },
  { title: 'มันเป็นใคร', artist: 'Polycat' },
  { title: 'ดูดี', artist: 'Polycat' },
  { title: 'เพื่อนไม่จริง', artist: 'Polycat' },
  { title: 'เป็นเพราะฝน', artist: 'Polycat' },
  { title: 'มัธยม', artist: 'Polycat' },
  { title: 'ภักดี', artist: 'Polycat' },
  { title: 'เพื่อนพระเอก', artist: 'Polycat' },
  { title: 'ข้อความรูปยิ้ม', artist: 'Polycat' },
  { title: 'ล้มแชมป์', artist: 'Polycat' },
  { title: 'ข่าวดี', artist: 'Polycat' },
  { title: 'ผู้ช่วยที่ดีที่สุด', artist: 'Polycat' },
  { title: 'ถ้าเธอคิดจะลืมเขา', artist: 'Polycat' },
  { title: 'ตอนที่เธอมานอนที่ตัก', artist: 'Polycat' },
  { title: 'มานี่มา', artist: 'Polycat' },
  { title: 'ธรรมดาแสนพิเศษ', artist: 'Anatomy Rabbit' },
  { title: 'คำตอบ', artist: 'Safeplanet' },
  { title: 'ลา ลา ลา', artist: 'Dept' },
  { title: 'ธาตุทองซาวด์', artist: 'YOUNGOHM' },
  { title: 'เฉยเมย', artist: 'YOUNGOHM' },
  { title: 'ก่อนฤดูฝน', artist: 'THE TOYS' },
  { title: 'ลาลาลอย', artist: 'THE TOYS' },
  { title: 'หน้าหนาวที่แล้ว', artist: 'THE TOYS' },
  { title: 'นอนได้แล้ว', artist: 'THE TOYS' },
  { title: '04:00', artist: 'THE TOYS' },
  { title: 'เมะ', artist: 'THE TOYS' },
  { title: 'พูดไม่ออก', artist: 'THE TOYS' },
  { title: 'อาหมวยหาย', artist: 'THE TOYS' },
  { title: 'ไวน์ลดา', artist: 'THE TOYS' },
  { title: 'วายร้าย', artist: 'URBOYTJ' },
  { title: 'แดงกับเขียว', artist: 'TaitosmitH' },
  // ฮิตอมตะร้องตามได้ทุกคน (90s–2010s)
  { title: 'คุกเข่า', artist: 'Cocktail' },
  { title: 'เธอ', artist: 'Cocktail' },
  { title: 'คู่ชีวิต', artist: 'Cocktail' },
  { title: 'แสงสุดท้าย', artist: 'Bodyslam' },
  { title: 'เรือเล็กควรออกจากฝั่ง', artist: 'Bodyslam' },
  { title: 'ความเชื่อ', artist: 'Bodyslam' },
  { title: 'ไกลแค่ไหน คือ ใกล้', artist: 'Getsunova' },
  { title: 'ทิ้งไว้กลางทาง', artist: 'Potato' },
  { title: 'ปากดี', artist: 'Potato' },
  { title: 'เชือกวิเศษ', artist: 'Labanoon' },
  { title: 'แพ้ทาง', artist: 'Labanoon' },
  { title: 'อ้าว', artist: 'Atom Chanakan' },
  { title: 'ทางของฝุ่น', artist: 'Atom Chanakan' },
  { title: 'คำยินดี', artist: 'Klear' },
  { title: 'กาลครั้งหนึ่ง', artist: 'Stamp' },
  { title: 'ความคิด', artist: 'Stamp' },
  { title: 'ซ่อนกลิ่น', artist: 'Palmy' },
  { title: 'คิดมาก', artist: 'Palmy' },
  { title: 'เข้ากันดี', artist: 'Scrubb' },
  { title: 'ซมซาน', artist: 'Loso' },
  { title: 'ใจสั่งมา', artist: 'Loso' },
  { title: 'จิ๊จ๊ะ', artist: 'Silly Fools' },
  { title: 'ขี้หึง', artist: 'Silly Fools' },
  { title: 'ฤดูร้อน', artist: 'Paradox' },
  { title: 'จันทร์เจ้า', artist: 'Slot Machine' },
  { title: 'ผ่าน', artist: 'Slot Machine' },
  // เพิ่มเพลงฮิตยุคใหม่ & อมตะให้ครบ 120+ เพลง
  { title: 'กำแพงหัวใจ', artist: 'Mirrr' },
  { title: 'ไม่รู้ดิ', artist: 'Mirrr' },
  { title: 'เมื่อไหร่จะมี', artist: 'BLVCKHEART' },
  { title: 'Airdrop', artist: 'BLVCKHEART' },
  { title: 'เลือกคนที่เขารักเรา', artist: 'Three Man Down' },
  { title: 'ไปเถอะเธอ', artist: 'Three Man Down' },
  { title: 'จำเก่ง', artist: 'Tilly Birds' },
  { title: 'ถ้าเราเจอกันอีก', artist: 'Tilly Birds' },
  { title: 'บานปลาย', artist: 'BOWKYLION' },
  { title: 'ทราบแล้วเปลี่ยน', artist: 'BOWKYLION' },
  { title: 'แค่เธอ', artist: 'Jeff Satur' },
  { title: 'Ghost', artist: 'Jeff Satur' },
  { title: 'ฝืนตัวเองไม่เป็น', artist: 'NONT TANONT' },
  { title: 'มีผลต่อหัวใจ', artist: 'NONT TANONT' },
  { title: 'จำนน', artist: 'NONT TANONT' },
  { title: 'ลบไม่ได้ช่วยให้ลืม', artist: 'INK WARUNTORN' },
  { title: 'เกี่ยวกันไหม', artist: 'INK WARUNTORN' },
  { title: 'เหงา เหงา', artist: 'INK WARUNTORN' },
  { title: 'ท้ายปี', artist: 'Only Monday' },
  { title: 'จดจำ', artist: 'Only Monday' },
  { title: 'ไม่เปลี่ยนเลย', artist: 'Fellow Fellow' },
  { title: 'WATCH YOUR STEP', artist: 'BUS' },
  { title: 'LIAR', artist: 'BUS' },
  { title: 'หยดน้ำตา', artist: '4EVE' },
  { title: 'Test Me', artist: '4EVE' },
  { title: 'ที่ไม่รัก', artist: 'PROXIE' },
  { title: 'มูเตลู', artist: 'PiXXiE' },
  { title: 'เกินต้าน', artist: 'PiXXiE' },
  { title: 'กักตัว', artist: 'Violette Wautier' },
  { title: 'หากว่าเราไม่คิดถึงกัน', artist: 'Purpeech' },
  { title: 'พี่ๆ ตัดแว่นให้หน่อย', artist: 'Serious Bacon' },
  { title: 'รางวัลปลอบใจ', artist: 'Zom Marie' },
  { title: 'ต่อจากนี้เพลงรักทุกเพลงจะเป็นของเธอเท่านั้น', artist: 'No One Else' },
  { title: 'คนไกล', artist: 'Patrickananda' },
  { title: 'Galaxy', artist: 'D GERRARD' },
  { title: 'รถไฟบนฟ้า', artist: 'D GERRARD' },
  { title: 'Ride', artist: 'HYBS' },
  { title: 'Dancing with my phone', artist: 'HYBS' },
  { title: 'Lover Boy', artist: 'Phum Viphurit' },
  { title: 'รอให้เธอบอก', artist: 'Whal & Dolph' },
  { title: 'พักก่อน', artist: 'MILLI' },
  { title: 'ดวงเดือน', artist: 'Joey Phuwasit' },
  { title: 'ยาพิษ', artist: 'Bodyslam' },
  { title: 'อกหัก', artist: 'Bodyslam' },
  { title: 'งมงาย', artist: 'Bodyslam' },
  { title: 'คนที่ถูกรัก', artist: 'Bodyslam' },
  { title: 'รักแท้ดูแลไม่ได้', artist: 'Potato' },
  { title: 'ไม่ให้เธอไป', artist: 'Potato' },
  { title: 'ขอบคุณที่รักกัน', artist: 'Potato' },
  { title: 'งานเต้นรำในคืนพระจันทร์เต็มดวง', artist: 'Cocktail' },
  { title: 'ดึงดัน', artist: 'Cocktail' },
  { title: 'เล่นของสูง', artist: 'Big Ass' },
  { title: 'พรหมลิขิต', artist: 'Big Ass' },
  { title: 'อย่างน้อย', artist: 'Big Ass' },
  { title: 'ยาม', artist: 'Labanoon' },
  { title: 'พลังงานจน', artist: 'Labanoon' },
  { title: 'คำถามซึ่งไร้คนตอบ', artist: 'Getsunova' },
  { title: 'คนไม่จำเป็น', artist: 'Getsunova' },
  { title: 'หน่วง', artist: 'Room39' },
  { title: 'เป็นทุกอย่าง', artist: 'Room39' },
  { title: 'ขอ', artist: 'Lomosonic' },
  { title: 'ฟ้า', artist: 'Tattoo Colour' },
  { title: 'โกหก', artist: 'Tattoo Colour' },
  { title: 'ยินดีที่ไม่รู้จัก', artist: '25hours' },
  { title: 'ทำได้เพียง', artist: '25hours' },
  { title: 'ไม่เคย', artist: '25hours' },
  { title: 'ของขวัญ', artist: 'Musketeers' },
  { title: 'ไกล', artist: 'Musketeers' },
  { title: 'Unloveable', artist: 'Mild' },
  { title: 'ซาโยนาระ', artist: 'Mild' },
  { title: 'ทักครับ', artist: 'Lipta' },
  { title: 'ไปอยู่ที่ไหนมา', artist: 'Lipta' },
  { title: 'คู่กัน', artist: 'Scrubb' },
  { title: 'ใกล้', artist: 'Scrubb' },
  { title: 'พูดไม่คิด', artist: 'Season Five' },
  { title: 'รักไม่ต้องการเวลา', artist: 'Klear' },
  { title: 'สิ่งของ', artist: 'Klear' },
  { title: 'อยู่ต่อเลยได้ไหม', artist: 'Singto Numchok' },
  { title: 'อาย', artist: 'Singto Numchok' },
  { title: 'เธอเป็นแฟนฉันแล้ว', artist: 'NUM KALA' },
  { title: 'ขอเช็ดน้ำตา', artist: 'Clash' },
  { title: 'กอด', artist: 'Clash' },
  { title: 'เพื่อนสนิท', artist: 'Endorphine' },
  { title: 'น้ำเต็มแก้ว', artist: 'Endorphine' },
  { title: 'เราและนาย', artist: 'Loso' },
  { title: 'อะไรก็ยอม', artist: 'Loso' },
  { title: 'วัดใจ', artist: 'Silly Fools' },
  { title: 'ผิดที่ไว้ใจ', artist: 'Silly Fools' },
  { title: 'ตาสว่าง', artist: 'Modern Dog' },
  { title: 'บุษบา', artist: 'Modern Dog' },
  { title: 'หยุด', artist: 'Groove Riders' },
  { title: 'ข้อความ', artist: 'Pause' },
  { title: 'ที่ว่าง', artist: 'Pause' },
  // เพิ่มตามคำขอ: Yented, Season Five, YOUNGOHM, WANYAi, MAIYARAP, Musketeers, Badmixy, Kamikaze + แนวคล้ายกัน
  { title: 'ว้าวุ่น', artist: 'Yented' },
  { title: 'วิภาวดี', artist: 'Yented' },
  { title: 'Her', artist: 'Yented' },
  { title: 'แหลก', artist: 'Season Five' },
  { title: 'Event', artist: 'Season Five' },
  { title: 'นางสาวไทย', artist: 'Season Five' },
  { title: 'ดูไว้', artist: 'YOUNGOHM' },
  { title: 'ธารารัตน์', artist: 'YOUNGOHM' },
  { title: 'ไฟเย็น', artist: 'YOUNGOHM' },
  { title: 'เจ็บจนพอ', artist: 'WANYAi' },
  { title: 'ลืมไป', artist: 'WANYAi' },
  { title: 'ไปได้ดี', artist: 'WANYAi' },
  { title: 'เงา', artist: 'WANYAi' },
  { title: 'เก็บไว้ในใจไม่พอ', artist: 'MAIYARAP' },
  { title: 'แฟนใหม่หน้าคุ้น', artist: 'MAIYARAP' },
  { title: 'อยากให้เธอลอง', artist: 'Musketeers' },
  { title: 'Dancing', artist: 'Musketeers' },
  { title: 'แค่คุณ', artist: 'Musketeers' },
  { title: 'ฟ้ารักพ่อ', artist: 'Badmixy' },
  { title: 'หายใจเป็นเธอ', artist: 'Four-Mod' },
  { title: 'เด็กมีปัญหา', artist: 'Four-Mod' },
  { title: 'รักต้องเปิด(แน่นอก)', artist: '3.2.1' },
  { title: 'เสียใจแต่ไม่แคร์', artist: 'Waii' },
  { title: 'คำถาม', artist: 'Faye Fang Kaew' },
  { title: 'เหงาปาก', artist: 'K-OTIC' },
  { title: 'รักได้รักไปแล้ว', artist: 'Four-Mod' },
  // แนวคล้ายกัน ฮิตติดหู (Hip-Hop / Pop-R&B / Indie / T-Pop)
  { title: 'เป็นไรไหม', artist: 'OG-ANIC' },
  { title: 'จำเลยรัก', artist: 'F.HERO' },
  { title: 'เสือสิ้นลาย', artist: 'F.HERO' },
  { title: 'ถ้าเขาจะรัก (ยืนเฉยๆเขาก็รัก)', artist: 'First Anuwat' },
  { title: 'คลั่งรัก', artist: 'First Anuwat' },
  { title: 'พี่ชอบหนูที่สุดเลย', artist: 'PONCHET' },
  { title: 'ภาพจำ', artist: 'Pop Pongkool' },
  { title: 'สลักจิต', artist: 'Pop Pongkool' },
  { title: 'มีแฟนแล้ว', artist: 'Oat Pramote' },
  { title: 'รักแรกพบ', artist: 'Tattoo Colour' },
  { title: 'ลืมแทบไม่ไหว', artist: 'SARAN' },
  { title: 'ตกหลุมรักรอบที่ล้าน', artist: 'KINKAWORN' },
  { title: 'ขอให้เธอใจดี', artist: 'FREEHAND' },
  // SARAN + แร็ป / Hip-Hop / R&B
  { title: 'ใจพัง', artist: 'SARAN' },
  { title: 'ไม่ต้องห่วง', artist: 'SARAN' },
  { title: 'Morning', artist: 'LAZYLOXY' },
  { title: 'อยากนอนกับเธอ', artist: 'OG-ANIC' },
  { title: 'ทน', artist: 'SPRITE' },
  { title: 'บังอร', artist: 'SPRITE' },
  { title: 'ปิก้า ปิก้า', artist: 'SPRITE' },
  { title: 'ผูกพันต้องลา', artist: 'GAVIN:D' },
  { title: 'A รักได้ป่าว', artist: 'GAVIN:D' },
  { title: 'หลอก', artist: 'NICECNX' },
  { title: 'เบอร์มาดิ', artist: 'P-HOT' },
  { title: 'Bye Bye', artist: 'P-HOT' },
  { title: 'ฉบับปรับปรุง', artist: 'ZENTYARB' },
  { title: 'ยอมขอบตาดำ', artist: 'RachYO' },
  // อินดี้ / อกหัก / ฟังสบายยุคใหม่
  { title: 'แฟนเก่าคนโปรด', artist: 'SLAPKISS' },
  { title: 'ให้ลืมได้ไง', artist: 'SLAPKISS' },
  { title: 'รสหวาน', artist: 'FREEHAND' },
  { title: 'ฝันที่ไม่ปลอดภัย', artist: 'Television off' },
  { title: 'ปล่อยให้ตัวฉันไป', artist: 'Moving and Cut' },
  { title: 'ผู้ถูกเลือกให้ผิดหวัง', artist: 'เรนิษรา' },
  { title: 'แก้มน้องนางนั้นแดงกว่าใคร', artist: 'เขียนไขและวานิช' },
  { title: 'เจ้าสาวไฉไล', artist: 'อภิรมย์' },
  { title: 'ผิงไฟ', artist: 'อภิรมย์' },
  { title: 'ทิ้งไว้อย่างพอใจ', artist: 'Purpeech' },
  // T-Pop ยุคนี้
  { title: 'ฉ่ำ', artist: 'LYKN' },
  { title: 'LOLAY', artist: 'ATLAS' },
  { title: 'มังคุด', artist: 'ATLAS' },
  { title: 'MY TIME', artist: 'PERSES' },
  { title: 'น่ารักน้อยลงหน่อย', artist: 'PERSES' },
  { title: 'Mona Lisa', artist: 'DICE' },
  { title: 'โดนเทแต่เท่ค่ะ', artist: 'bamm' },
  // Pop-Rock / คลาสสิกร้องตามได้ทั้งประเทศ
  { title: 'ลูกอม', artist: 'วัชราวลี' },
  { title: 'ร่มสีเทา', artist: 'วัชราวลี' },
  { title: 'เธอคือใคร', artist: 'ETC.' },
  { title: 'เปลี่ยน', artist: 'ETC.' },
  { title: 'จูบ', artist: 'Jetset\'er' },
  { title: 'เธอเก่ง', artist: 'Jetset\'er' },
  { title: 'โปรดส่งใครมารักฉันที', artist: 'Instinct' },
  { title: 'ไม่มีเธอ', artist: 'Retrospect' },
  { title: 'ปล่อยฉัน', artist: 'Retrospect' },
  { title: 'ไม่รัก...ไม่ต้อง', artist: 'New Jiew' },
  { title: 'คนเจ้าน้ำตา', artist: 'New Jiew' },
  { title: 'เรื่องที่ขอ', artist: 'Lula' },
  { title: 'ตุ๊กตาหน้ารถ', artist: 'Lula' },
  { title: 'อยู่บำรุง', artist: 'Wan Thanakrit' },
  { title: 'ระยะปลอดภัย', artist: 'Wan Thanakrit' },
  // Boy Peacemaker + ตำนานเพลงช้า-อกหัก-คาราโอเกะยุค 2000s–2010s
  { title: 'ส่วนเกิน', artist: 'Boy Peacemaker' },
  { title: 'ความอ่อนแอ', artist: 'Boy Peacemaker' },
  { title: 'เนื้อคู่', artist: 'Boy Peacemaker' },
  { title: 'เหงา', artist: 'Boy Peacemaker' },
  { title: 'การเปลี่ยนแปลง', artist: 'Boy Peacemaker' },
  { title: 'พื้นที่ทับซ้อน', artist: 'Boy Peacemaker' },
  { title: 'จากคนรักเก่า', artist: 'Aof Pongsak' },
  { title: 'แทงข้างหลัง..ทะลุถึงหัวใจ', artist: 'Aof Pongsak' },
  { title: 'จุดอ่อนของฉันอยู่ที่หัวใจ', artist: 'Aof Pongsak' },
  { title: 'เรื่องจริงยิ่งกว่านิยาย', artist: 'Aof Pongsak' },
  { title: 'คนที่ไม่เข้าตา', artist: 'Calories Blah Blah' },
  { title: 'อยากรู้...แต่ไม่อยากถาม', artist: 'Calories Blah Blah' },
  { title: 'แพ้คำว่ารัก', artist: 'Calories Blah Blah' },
  { title: 'ภูมิแพ้กรุงเทพ', artist: 'Pang Nakarin' },
  { title: 'คนมีเสน่ห์', artist: 'Pang Nakarin' },
  { title: 'ทำอะไรสักอย่าง', artist: 'Pang Nakarin' },
  { title: 'คบไม่ได้', artist: 'Pang Nakarin' },
  { title: 'รักเธอ', artist: 'Tor Saksit' },
  { title: 'คนข้างล่าง', artist: 'Ben Chalatit' },
  { title: 'ระยะทำใจ', artist: 'Gun Napat' },
  { title: 'ครึ่งใจ', artist: 'Gun Napat' },
  { title: 'I Need Somebody', artist: 'Bie Sukrit' },
  { title: 'จังหวะหัวใจ', artist: 'Bie Sukrit' },
  { title: 'คนใจง่าย', artist: 'Ice Sarunyu' },
  { title: 'ก้อนหินก้อนนั้น', artist: 'Rose Sirintip' },
  { title: 'คำขอร้องของผู้หญิงตาดำๆ', artist: 'Punch' },
  { title: 'เราคงต้องเป็นแฟนกัน', artist: 'Punch' },
  { title: 'ตบมือข้างเดียว', artist: 'Parn Thanaporn' },
  { title: 'หวง', artist: 'Parn Thanaporn' },
  { title: 'คนเดินถนน', artist: 'Palapon' },
  { title: 'ยังยิ้มได้', artist: 'Palapon' },
  { title: 'ว่างแล้วช่วยโทรกลับ', artist: 'Lydia' },
  { title: 'คิดถึงฉันไหมเวลาที่เธอ', artist: 'Taxi' },
  { title: 'ต่อหน้าฉัน', artist: 'D2B' },
  // ก้อง ห้วยไร่ + ลูกทุ่ง / อินดี้อีสานร้อยล้านวิว
  { title: 'ไสว่าสิบ่ถิ่มกัน', artist: 'Kong Huayrai' },
  { title: 'คู่คอง', artist: 'Kong Huayrai' },
  { title: 'สายแนนหัวใจ', artist: 'Kong Huayrai' },
  { title: 'ทางหินแห่', artist: 'Kong Huayrai' },
  { title: 'โอ้ละน้อ', artist: 'Kong Huayrai' },
  { title: 'คำว่าฮักกัน มันเหี่ยถิ่มไส', artist: 'มนต์แคน แก่นคูน' },
  { title: 'วอนหลวงพ่อรวย', artist: 'มนต์แคน แก่นคูน' },
  { title: 'คนบ้านเดียวกัน', artist: 'ไผ่ พงศธร' },
  { title: 'ถิ่มอ้ายไว้ตรงนี้ล่ะ', artist: 'ไผ่ พงศธร' },
  { title: 'อ้ายมีเหตุผล', artist: 'เบิ้ล ปทุมราช' },
  { title: 'ผู้สาวขาเลาะ', artist: 'ลำไย ไหทองคำ' },
  { title: 'เต่างอย', artist: 'จินตหรา พูนลาภ' },
  { title: 'คำแพง', artist: 'แซ็ค ชุมแพ' },
  { title: 'ไม่ใช่แฟนทำแทนไม่ได้', artist: 'ตั๊กแตน ชลดา' },
  { title: 'ดอกหญ้าในป่าปูน', artist: 'ต่าย อรทัย' },
  { title: 'ระเบิดเวลา', artist: 'ศาล สานศิลป์' },
  { title: 'ขอบใจเด้อ', artist: 'ศาล สานศิลป์' },
];

export const CATEGORIES = {
  'mega-hits': {
    id: 'mega-hits',
    name: 'เฉพาะเพลงฮิต (Mega Hits)',
    subtitle: 'คัดเฉพาะเพลงดังระดับล้านวิว ร้องตามได้แน่นอน',
    badge: 'ดังสุด ๆ 🔥',
    color: 'from-rose-500 to-pink-500',
    artists: [] // Uses curated MEGA_HITS_LIST
  },
  'thai-modern': {
    id: 'thai-modern',
    name: 'เพลงไทยยุคใหม่ & T-Pop',
    subtitle: 'ฮิตยุค 2020s–ปัจจุบัน (เช่น Mirrr, Three Man Down)',
    badge: 'ฮิตสุดตอนนี้',
    color: 'from-violet-500 to-fuchsia-500',
    artists: [
      'Mirrr', 'BLVCKHEART', 'Three Man Down', 'Tilly Birds', 'BOWKYLION', 'Jeff Satur',
      'NONT TANONT', 'INK WARUNTORN', 'PUN', 'Only Monday', 'Fellow Fellow',
      'Dept', 'Safeplanet', 'Anatomy Rabbit', 'Whal & Dolph', 'BUS because of you i shine',
      '4EVE', 'PROXIE', 'PiXXiE', 'LYKN', 'Billkin', 'PP Krit', 'NuNew',
      'Violette Wautier', 'Polycat', 'Paper Planes', 'TaitosmitH', 'THE TOYS',
      'URBOYTJ', 'MILLI', 'YOUNGOHM', 'SARAN', 'Purpeech', 'Serious Bacon',
      'Zom Marie', 'D GERRARD', 'Patrickananda', 'HYBS', 'Yented',
      'Television off', 'Moving and Cut', 'Freehand', 'No One Else', 'SLAPKISS',
      'Sarah Salola', 'LANDOKMAI', 'WIM', 'Phum Viphurit', 'Joey Phuwasit',
      'PERSES', 'ATLAS', 'bamm'
    ]
  },
  'thai-indie': {
    id: 'thai-indie',
    name: 'อินดี้ & อัลเทอร์เนทีฟไทย',
    subtitle: 'สายอินดี้ฟังสบาย (เช่น Dept, Safeplanet)',
    badge: 'สายอินดี้',
    color: 'from-cyan-500 to-blue-500',
    artists: [
      'Mirrr', 'BLVCKHEART', 'Dept', 'Safeplanet', 'Anatomy Rabbit', 'Whal & Dolph',
      'Polycat', 'Scrubb', 'Purpeech', 'Yented', 'Television off',
      'Moving and Cut', 'Freehand', 'HYBS', 'LANDOKMAI', 'Phum Viphurit',
      'Tilly Birds', 'Three Man Down', 'Only Monday', 'Fellow Fellow',
      'Serious Bacon', 'Tattoo Colour', 'Greasy Cafe', 'Desktop Error',
      'Yellow Fang', 'The Yers', 'Lomosonic', 'Solitude Is Bliss', 'เขียนไขและวานิช'
    ]
  },
  'thai-2010s': {
    id: 'thai-2010s',
    name: 'เพลงไทยยุค 2010s',
    subtitle: 'เพลงฮิตยุค 2010s (เช่น Bodyslam, Cocktail)',
    badge: 'ยุค 2010s',
    color: 'from-amber-500 to-orange-500',
    artists: [
      'Bodyslam', 'Potato', 'Cocktail', 'Lomosonic', 'Getsunova', 'Room39',
      'Stamp', 'Singto Numchok', 'Atom Chanakan', 'Season Five', 'Klear',
      'Big Ass', 'Labanoon', 'Paradox', 'Slot Machine', 'Mild', 'Lipta',
      'Tattoo Colour', '25hours', 'Musketeers', 'ETC.', 'Jetset\'er',
      'NUM KALA', 'Instinct', 'Oat Pramote', 'Pop Pongkool', 'Wan Thanakrit',
      'Lula', 'Da Endorphine', 'New Jiew', 'Palmy'
    ]
  },
  'thai-90s-2000s': {
    id: 'thai-90s-2000s',
    name: 'ตำนานไทยยุค 90s–2000s',
    subtitle: 'เพลงดังยุค 90s–2000s (เช่น Loso, Silly Fools)',
    badge: 'คลาสสิก',
    color: 'from-rose-500 to-pink-500',
    artists: [
      'Loso', 'Silly Fools', 'Modern Dog', 'Boyd Kosiyabong', 'Bird Thongchai',
      'Asanee Wasan', 'Tata Young', 'D2B', 'Clash', 'Endorphine', 'Palmy',
      'Groove Riders', 'Pru', 'Flure', 'Pause', 'Blackhead', 'Zeal',
      'AB Normal', 'Taxi', 'Nuvo', 'Micro', 'J Jetrin', 'Four-Mod',
      'K-OTIC', 'Faye Fang Kaew', 'Waii'
    ]
  },
  'thai-lukthung': {
    id: 'thai-lukthung',
    name: 'ลูกทุ่ง & เพื่อชีวิตฮิต',
    subtitle: 'ลูกทุ่งและเพื่อชีวิต (เช่น โจอี้ ภูวศิษฐ์)',
    badge: 'ม่วนจอย',
    color: 'from-emerald-500 to-teal-500',
    artists: [
      'โจอี้ ภูวศิษฐ์', 'มนต์แคน แก่นคูน', 'ไผ่ พงศธร', 'ต่าย อรทัย',
      'ก้อง ห้วยไร่', 'เบิ้ล ปทุมราช', 'จินตหรา พูนลาภ', 'ลำไย ไหทองคำ',
      'ปู พงษ์สิทธิ์', 'คาราบาว', 'TaitosmitH', 'ศาล สานศิลป์', 'ปราง ปรางทิพย์'
    ]
  },
  'international': {
    id: 'international',
    name: 'เพลงสากล & K-Pop ฮิต',
    subtitle: 'สากลและ K-Pop ฮิต (เช่น Bruno Mars, ROSÉ)',
    badge: 'สากล & K-Pop',
    color: 'from-indigo-500 to-sky-500',
    artists: [
      'Taylor Swift', 'The Weeknd', 'Bruno Mars', 'Billie Eilish',
      'Olivia Rodrigo', 'Sabrina Carpenter', 'Dua Lipa', 'Ed Sheeran',
      'Coldplay', 'Ariana Grande', 'Justin Bieber', 'Maroon 5', 'Adele',
      'Harry Styles', 'SZA', 'Post Malone', 'Charlie Puth', 'Lauv',
      'LANY', 'Keshi', 'Joji', 'ROSÉ', 'LISA', 'JENNIE', 'Jungkook',
      'NewJeans', 'aespa', 'BLACKPINK', 'BTS', 'IVE', 'Fujii Kaze', 'YOASOBI'
    ]
  },
  'all-thai': {
    id: 'all-thai',
    name: 'รวมเพลงไทยทุกยุค',
    subtitle: 'คละเพลงไทยครบทุกยุค ตั้งแต่ 90s ถึงปัจจุบัน',
    badge: 'ครบทุกยุค',
    color: 'from-purple-500 to-pink-500',
    artists: [] // Dynamically combines thai-modern + thai-2010s + thai-90s-2000s
  },
  'all-mix': {
    id: 'all-mix',
    name: 'รวมฮิตไทย + สากล',
    subtitle: 'คละทุกแนว เหมาะเปิดตี้แข่งกับเพื่อน',
    badge: 'รวมมิตร',
    color: 'from-fuchsia-500 to-amber-500',
    artists: [] // Combines all
  }
};

export const FEATURED_ARTISTS = [
  'Mirrr', 'BLVCKHEART', 'THE TOYS', 'SARAN', 'Boy Peacemaker', 'Three Man Down', 'Tilly Birds', 'BOWKYLION', 'Jeff Satur',
  'NONT TANONT', 'INK WARUNTORN', 'PUN', 'Only Monday', 'Fellow Fellow',
  'Yented', 'Season Five', 'YOUNGOHM', 'WANYAi', 'MAIYARAP', 'Musketeers', 'Badmixy',
  'LAZYLOXY', 'SPRITE', 'SLAPKISS', 'LYKN', 'ETC.', 'วัชราวลี', 'Aof Pongsak', 'Pang Nakarin', 'Calories Blah Blah',
  'Dept', 'Safeplanet', 'Anatomy Rabbit', 'BUS because of you i shine',
  '4EVE', 'PROXIE', 'Polycat', 'ก้อง ห้วยไร่', 'Billkin', 'PP Krit', 'Bodyslam',
  'Cocktail', 'Potato', 'Loso', 'Silly Fools', 'Joey Phuwasit',
  'Taylor Swift', 'The Weeknd', 'Bruno Mars', 'ROSÉ', 'NewJeans'
];

// In-memory cache: artistKey -> { fetchedAt, songs: [...] }
let cacheStore = { artists: {} };

function loadCacheFromDisk() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.artists) {
        cacheStore = parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load song cache:', err.message);
  }
}

let saveTimer = null;
function scheduleSaveCache() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      if (!fs.existsSync(CACHE_DIR)) {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
      }
      fs.writeFileSync(CACHE_FILE, JSON.stringify(cacheStore), 'utf-8');
    } catch (err) {
      console.warn('Could not save song cache:', err.message);
    }
  }, 1500);
}

loadCacheFromDisk();

export function cleanTrackTitle(title = '') {
  return title
    .replace(/\s*\(feat\..*?\)/gi, '')
    .replace(/\s*\[feat\..*?\]/gi, '')
    .replace(/\s*feat\.\s+.*$/gi, '')
    .replace(/\s*\(ft\..*?\)/gi, '')
    .replace(/\s*-\s*Single$/i, '')
    .replace(/\s*\(Remastered.*?\)/gi, '')
    .replace(/\s*\(Live.*?\)/gi, '')
    .replace(/\s*\(Acoustic.*?\)/gi, '')
    .replace(/\s*\(From.*?\)/gi, '')
    .replace(/\s*\(OST.*?\)/gi, '')
    .replace(/\s*\(Official.*?\)/gi, '')
    .trim();
}

export function normalizeText(str = '') {
  return str
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/['"`.,!?;:\-_/\\&+~@#$%^*()[\]{}|<>]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

const NON_ORIGINAL_PATTERNS = [
  'cover', 'คัฟเวอร์', 'คัพเวอร์',
  'karaoke', 'คาราโอเกะ', 'instrumental', 'backing track', 'ringtone',
  'sped up', 'slowed', 'nightcore', '8d audio', 'lullaby', 'music box',
  'piano ver', 'guitar ver', 'lo-fi', 'lofi',
  'live', 'บันทึกการแสดงสด', 'คอนเสิร์ต', 'concert', 'unplugged',
  'acoustic', 'อะคูสติก', 'remix', 'รีมิกซ์', 'medley', 'เมดเล่ย์', 'mashup',
  'tribute', 'the voice', 'the mask', 'หน้ากาก',
  'ชวนน้องมาร้องเพลง', 'rearranged', 'ver.', 'version', 'เวอร์ชั่น', 'เวอร์ชัน',
  'orchestra', 'symphony', 'minus one', 'demo'
];

function isOriginalStudioTrack(item) {
  const fields = [
    (item.trackName || '').toLowerCase(),
    (item.collectionName || '').toLowerCase(),
    (item.artistName || '').toLowerCase(),
  ];
  for (const text of fields) {
    for (const bad of NON_ORIGINAL_PATTERNS) {
      if (text.includes(bad)) return false;
    }
  }
  return true;
}

function mapItunesItem(item) {
  if (!item || !item.previewUrl || !item.trackName || !item.artistName) return null;
  if (!isOriginalStudioTrack(item)) return null;

  const releaseYear = item.releaseDate ? new Date(item.releaseDate).getFullYear() : null;
  const artworkUrl = item.artworkUrl100
    ? item.artworkUrl100.replace('100x100bb', '600x600bb')
    : '';

  return {
    id: String(item.trackId),
    title: item.trackName,
    cleanTitle: cleanTrackTitle(item.trackName),
    artist: item.artistName,
    album: item.collectionName || '',
    artworkUrl,
    previewUrl: item.previewUrl,
    releaseYear,
    genre: item.primaryGenreName || 'Music',
  };
}

function deduplicateSongs(songs) {
  const seen = new Set();
  const out = [];
  for (const s of songs) {
    if (!s || !s.previewUrl) continue;
    const key = `${normalizeText(s.cleanTitle)}::${normalizeText(s.artist)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function fetchSongsByArtist(artistName, limit = 25) {
  const resolvedName = resolveCanonicalArtist(artistName);
  const key = resolvedName.trim().toLowerCase();
  const cached = cacheStore.artists[key];
  if (cached && cached.songs && cached.songs.length > 0 && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.songs;
  }

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(resolvedName)}&country=TH&media=music&entity=song&limit=${Math.min(limit * 2, 60)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SongAraiGame/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
    const data = await res.json();
    const rawItems = Array.isArray(data.results) ? data.results : [];

    // STRICTLY keep only tracks performed by the target artist (no covers by other singers!)
    const normQuery = normalizeText(resolvedName);
    const mapped = rawItems.map(mapItunesItem).filter(Boolean);
    const exactArtist = mapped.filter((s) => {
      const na = normalizeText(s.artist);
      return na === normQuery || na.includes(normQuery) || normQuery.includes(na);
    });

    const chosen = deduplicateSongs(exactArtist).slice(0, limit);

    if (chosen.length > 0) {
      cacheStore.artists[key] = {
        fetchedAt: Date.now(),
        songs: chosen,
      };
      scheduleSaveCache();
    }
    return chosen;
  } catch (err) {
    console.warn(`Failed fetching artist "${artistName}":`, err.message);
    return cached?.songs || [];
  }
}

export async function searchSongsLive(query, limit = 15) {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const expandedTerms = expandQueryAliases(trimmed);
  const compactTerms = expandedTerms.map((t) => stripPunctuation(t));

  const scoreSong = (s) => {
    const title = (s.cleanTitle || s.title || '').toLowerCase();
    const fullTitle = (s.title || '').toLowerCase();
    const artist = (s.artist || '').toLowerCase();
    const titleClean = stripPunctuation(title);
    const fullTitleClean = stripPunctuation(fullTitle);
    const artistClean = stripPunctuation(artist);

    let best = 0;
    for (let i = 0; i < expandedTerms.length; i++) {
      const qLower = expandedTerms[i];
      const qClean = compactTerms[i];
      if (!qClean) continue;
      if (title.startsWith(qLower) || titleClean.startsWith(qClean) || fullTitleClean.startsWith(qClean)) {
        best = Math.max(best, 100);
      } else if (artist.startsWith(qLower) || artistClean.startsWith(qClean)) {
        best = Math.max(best, 88);
      } else if (title.includes(qLower) || fullTitle.includes(qLower) || titleClean.includes(qClean) || fullTitleClean.includes(qClean)) {
        best = Math.max(best, 65);
      } else if (artist.includes(qLower) || artistClean.includes(qClean)) {
        best = Math.max(best, 50);
      }
    }
    return best;
  };

  // First check cached songs for instant accurate local matches (works with Thai aliases like โลโซ -> Loso!)
  const localMatches = [];
  for (const entry of Object.values(cacheStore.artists)) {
    for (const s of entry.songs || []) {
      const sc = scoreSong(s);
      if (sc > 0) {
        localMatches.push({ song: s, score: sc + 10 });
      }
    }
  }

  // Also query iTunes TH (using expanded English/canonical song or artist alias if matched, plus original query)
  let remoteMatches = [];
  if (trimmed.length >= 2) {
    const primaryAlias = expandedTerms.find((t) => t !== trimmed.toLowerCase()) || resolveCanonicalArtist(trimmed);
    const searchTerms = Array.from(new Set([primaryAlias, trimmed])).filter(Boolean).slice(0, 2);
    try {
      const responses = await Promise.all(
        searchTerms.map(async (term) => {
          const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=TH&media=music&entity=song&limit=20`;
          const res = await fetch(url, {
            headers: { 'User-Agent': 'SongAraiGame/1.0' },
            signal: AbortSignal.timeout(4500),
          });
          if (!res.ok) return [];
          const data = await res.json();
          return (data.results || []).map(mapItunesItem).filter(Boolean);
        })
      );
      for (const s of responses.flat()) {
        const sc = scoreSong(s);
        if (sc > 0) {
          remoteMatches.push({ song: s, score: sc });
        }
      }
    } catch {
      // fallback to local matches silently
    }
  }

  const combined = [...localMatches, ...remoteMatches].sort((a, b) => b.score - a.score);
  return deduplicateSongs(combined.map((x) => x.song)).slice(0, limit);
}

function getArtistsForCategory(categoryId) {
  if (categoryId === 'all-thai') {
    return [
      ...new Set([
        ...CATEGORIES['thai-modern'].artists,
        ...CATEGORIES['thai-2010s'].artists,
        ...CATEGORIES['thai-90s-2000s'].artists,
        ...CATEGORIES['thai-lukthung'].artists,
      ]),
    ];
  }
  if (categoryId === 'all-mix') {
    return [
      ...new Set([
        ...CATEGORIES['thai-modern'].artists,
        ...CATEGORIES['thai-2010s'].artists,
        ...CATEGORIES['thai-90s-2000s'].artists,
        ...CATEGORIES['international'].artists,
      ]),
    ];
  }
  return CATEGORIES[categoryId]?.artists || CATEGORIES['thai-modern'].artists;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchExactHitSong({ title, artist }) {
  const cacheKey = `hit::${title.toLowerCase()}::${artist.toLowerCase()}`;
  const cached = cacheStore.artists[cacheKey];
  if (cached && cached.songs && cached.songs.length > 0 && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.songs[0];
  }

  // First try matching from already-cached artist songs (instant!)
  const artistCached = cacheStore.artists[artist.trim().toLowerCase()];
  const normTargetTitle = normalizeText(title);
  if (artistCached?.songs?.length) {
    const found = artistCached.songs.find((s) => {
      const nt = normalizeText(s.cleanTitle || s.title);
      return nt.length >= 2 && (nt === normTargetTitle || nt.includes(normTargetTitle) || normTargetTitle.includes(nt));
    });
    if (found) {
      cacheStore.artists[cacheKey] = { fetchedAt: Date.now(), songs: [found] };
      scheduleSaveCache();
      return found;
    }
  }

  // Otherwise query iTunes TH directly for "title artist"
  try {
    const q = `${title} ${artist}`;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=TH&media=music&entity=song&limit=8`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SongAraiGame/1.0' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const mapped = (data.results || []).map(mapItunesItem).filter(Boolean);
    const normArtist = normalizeText(artist);

    // STRICTLY require BOTH title AND original artist match (never return another singer's cover!)
    const best = mapped.find((s) => {
      const nt = normalizeText(s.cleanTitle || s.title);
      const na = normalizeText(s.artist);
      const titleOk = nt.length >= 2 && (nt === normTargetTitle || nt.includes(normTargetTitle) || normTargetTitle.includes(nt));
      const artistOk = na.length >= 2 && (na === normArtist || na.includes(normArtist) || normArtist.includes(na));
      return titleOk && artistOk;
    });

    if (best) {
      cacheStore.artists[cacheKey] = { fetchedAt: Date.now(), songs: [best] };
      scheduleSaveCache();
      return best;
    }
  } catch {
    // ignore timeout
  }
  return null;
}

/**
 * Build a playable deck of songs for a game session.
 * Supports:
 * - category: category id
 * - artists: optional array of specific artist names (e.g. ['Mirrr', 'Three Man Down'])
 * - customQueries: optional array of song/artist lines imported by user
 * - era: 'all' | '90s' | '2000s' | '2010s' | '2020s'
 * - count: number of rounds needed
 */
export async function buildGameDeck({
  category = 'thai-modern',
  artists = [],
  customQueries = [],
  era = 'all',
  count = 10,
  excludeIds = [],
} = {}) {
  const excludeSet = new Set(
    Array.isArray(excludeIds) ? excludeIds.slice(0, 1500).map((id) => String(id)) : []
  );
  let pool = [];

  if (Array.isArray(customQueries) && customQueries.length > 0) {
    const cleanedLines = customQueries
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 30);
    const results = await Promise.all(
      cleanedLines.map(async (q) => {
        const hits = await searchSongsLive(q, 5);
        return hits.slice(0, 2);
      })
    );
    pool = deduplicateSongs(results.flat());
  } else if (Array.isArray(artists) && artists.length > 0) {
    const perArtistLimit = artists.length === 1 ? 30 : Math.max(10, Math.ceil((count * 2) / artists.length));
    const results = await Promise.all(
      artists.slice(0, 15).map((a) => fetchSongsByArtist(a, perArtistLimit))
    );
    pool = deduplicateSongs(results.flat());
  } else if (category === 'mega-hits') {
    // Load all cached Mega Hits instantly so the no-repeat bag covers the full catalog!
    const cachedMegaSongs = [];
    const uncachedHits = [];
    for (const h of MEGA_HITS_LIST) {
      const cacheKey = `hit::${h.title.toLowerCase()}::${h.artist.toLowerCase()}`;
      const cached = cacheStore.artists[cacheKey];
      if (cached && cached.songs && cached.songs.length > 0) {
        cachedMegaSongs.push(cached.songs[0]);
      } else {
        uncachedHits.push(h);
      }
    }

    if (cachedMegaSongs.length >= Math.max(count, 20)) {
      pool = deduplicateSongs(cachedMegaSongs);
    } else {
      const pickedUncached = shuffleArray(uncachedHits).slice(0, Math.max(count + 8, 20));
      const fetched = await Promise.all(pickedUncached.map((h) => fetchExactHitSong(h)));
      pool = deduplicateSongs([...cachedMegaSongs, ...fetched.filter(Boolean)]);
    }
  } else {
    const catArtists = getArtistsForCategory(category);
    // Prioritize already-cached artists so starting a game is near-instant!
    const cachedArtists = catArtists.filter((a) => {
      const entry = cacheStore.artists[a.trim().toLowerCase()];
      return entry && entry.songs && entry.songs.length > 0;
    });
    const uncachedArtists = catArtists.filter((a) => !cachedArtists.includes(a));

    const targetArtistCount = Math.min(catArtists.length, Math.max(16, count + 6));
    // Take mostly cached artists + at most 3 fresh uncached artists in parallel for variety without lag
    const freshToFetch = shuffleArray(uncachedArtists).slice(0, cachedArtists.length >= 6 ? 3 : 8);
    const fromCached = shuffleArray(cachedArtists).slice(0, Math.max(0, targetArtistCount - freshToFetch.length));
    const pickedArtists = [...new Set([...fromCached, ...freshToFetch])];

    // Fetch all picked artists in parallel (cached ones resolve in <1ms)
    const batchRes = await Promise.all(pickedArtists.map((a) => fetchSongsByArtist(a, 15)));
    pool.push(...batchRes.flat());
    pool = deduplicateSongs(pool);
  }

  // Era filter
  if (era && era !== 'all') {
    const filtered = pool.filter((s) => {
      if (!s.releaseYear) return false;
      if (era === '90s') return s.releaseYear >= 1990 && s.releaseYear <= 1999;
      if (era === '2000s') return s.releaseYear >= 2000 && s.releaseYear <= 2009;
      if (era === '2010s') return s.releaseYear >= 2010 && s.releaseYear <= 2019;
      if (era === '2020s') return s.releaseYear >= 2020;
      return true;
    });
    if (filtered.length >= Math.min(5, count)) {
      pool = filtered;
    }
  }

  // Helper: pick songs while keeping artists diverse (prefer 1 song per artist in multi-artist modes)
  const isMultiArtistMode = !artists || artists.length === 0;
  const pickDiverse = (candidates, needed, existingSongs = []) => {
    const picked = [];
    const pickedIds = new Set(existingSongs.map((s) => String(s.id)));
    const artistCount = new Map();
    for (const s of existingSongs) {
      const aKey = normalizeText(s.artist);
      artistCount.set(aKey, (artistCount.get(aKey) || 0) + 1);
    }

    const passes = isMultiArtistMode ? [1, 2, Infinity] : [Infinity];
    for (const maxPerArtist of passes) {
      if (picked.length >= needed) break;
      for (const song of candidates) {
        if (picked.length >= needed) break;
        const sid = String(song.id);
        if (pickedIds.has(sid)) continue;
        const aKey = normalizeText(song.artist);
        const c = artistCount.get(aKey) || 0;
        if (c < maxPerArtist) {
          picked.push(song);
          pickedIds.add(sid);
          artistCount.set(aKey, c + 1);
        }
      }
    }
    return picked;
  };

  // No-Repeat Bag: separate unplayed songs from previously played songs
  const freshPool = shuffleArray(pool.filter((s) => !excludeSet.has(String(s.id))));
  const usedPool = shuffleArray(pool.filter((s) => excludeSet.has(String(s.id))));

  let chosen = [];
  let historyReset = false;

  if (freshPool.length >= count) {
    chosen = pickDiverse(freshPool, count);
  } else {
    // Take all remaining fresh songs first, then refill from shuffled used pool and signal a bag reset
    chosen = pickDiverse(freshPool, freshPool.length);
    const needed = count - chosen.length;
    if (needed > 0 && usedPool.length > 0) {
      chosen = [...chosen, ...pickDiverse(usedPool, needed, chosen)];
    }
    if (excludeSet.size > 0) {
      historyReset = true;
    }
  }

  return {
    songs: chosen.slice(0, count),
    poolSize: pool.length,
    historyReset,
    remainingFresh: historyReset ? Math.max(0, pool.length - chosen.length) : Math.max(0, freshPool.length - chosen.length),
    autocompletePool: shuffleArray(pool).slice(0, 250).map((s) => ({
      id: s.id,
      title: s.title,
      cleanTitle: s.cleanTitle,
      artist: s.artist,
    })),
  };
}

/**
 * Deterministic Daily Challenge (5 songs per day based on YYYY-MM-DD seed)
 */
export async function getDailyChallenge() {
  const today = new Date().toISOString().slice(0, 10);
  // Seeded PRNG
  let seed = 0;
  for (let i = 0; i < today.length; i++) {
    seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const dailyArtists = [
    'Mirrr', 'Three Man Down', 'Tilly Birds', 'BOWKYLION', 'Jeff Satur',
    'NONT TANONT', 'INK WARUNTORN', 'PUN', 'Only Monday', 'Fellow Fellow',
    'Bodyslam', 'Cocktail', 'Polycat', 'BUS because of you i shine', '4EVE'
  ];

  // Pick 5 deterministic artists for today
  const chosenArtists = [];
  const available = [...dailyArtists];
  for (let i = 0; i < 5 && available.length > 0; i++) {
    const idx = Math.floor(rand() * available.length);
    chosenArtists.push(available.splice(idx, 1)[0]);
  }

  const fetched = await Promise.all(chosenArtists.map((a) => fetchSongsByArtist(a, 15)));
  const dailySongs = [];
  for (const list of fetched) {
    if (list.length > 0) {
      const idx = Math.floor(rand() * list.length);
      dailySongs.push(list[idx]);
    }
  }

  return {
    date: today,
    songs: dailySongs,
    autocompletePool: fetched.flat().map((s) => ({
      id: s.id,
      title: s.title,
      cleanTitle: s.cleanTitle,
      artist: s.artist,
    })),
  };
}

/**
 * Check if a user's guess matches the target song
 */
export function checkSongGuess(guessText, targetSong, selectedSongId = null) {
  if (selectedSongId && String(selectedSongId) === String(targetSong.id)) {
    return { correct: true, matchType: 'exact' };
  }

  const normGuess = normalizeText(guessText);
  if (!normGuess || normGuess.length < 2) {
    return { correct: false, matchType: 'none' };
  }

  const normTitle = normalizeText(targetSong.cleanTitle || targetSong.title);
  const normFullTitle = normalizeText(targetSong.title);

  // Check song title Thai<->English aliases (e.g. typing "คริปโตไนท์" for "Kryptonite" or "คิดแต่ไม่ถึง" for "คิด(แต่ไม่)ถึง")
  const normTitleStripped = stripPunctuation(targetSong.cleanTitle || targetSong.title);
  const normFullStripped = stripPunctuation(targetSong.title);
  const expandedGuess = expandQueryAliases(guessText).map((t) => stripPunctuation(t));
  for (const g of expandedGuess) {
    if (g.length >= 2 && (g === normTitleStripped || g === normFullStripped)) {
      return { correct: true, matchType: 'exact' };
    }
  }

  // Exact or close title match
  if (normGuess === normTitle || normGuess === normFullTitle) {
    return { correct: true, matchType: 'exact' };
  }

  // If user selected "Title - Artist" string
  const normCombined = normalizeText(`${targetSong.cleanTitle} ${targetSong.artist}`);
  if (normGuess === normCombined) {
    return { correct: true, matchType: 'exact' };
  }

  // Substring forgiveness for longer titles (e.g. Thai + English bilingual titles like "นิโคติน (Nicotine)")
  if (normTitle.length >= 4 && normGuess.length >= 3) {
    if (normTitle.includes(normGuess) && normGuess.length >= normTitle.length * 0.6) {
      return { correct: true, matchType: 'close' };
    }
    if (normGuess.includes(normTitle)) {
      return { correct: true, matchType: 'close' };
    }
  }

  // Check bilingual split parts (e.g., "นิโคติน" or "Nicotine" from "นิโคติน (Nicotine)")
  const parts = targetSong.title
    .split(/[()\[\]\-\/]/)
    .map((p) => normalizeText(p))
    .filter((p) => p.length >= 3);
  for (const part of parts) {
    if (normGuess === part) {
      return { correct: true, matchType: 'exact' };
    }
  }

  // Check if artist matches (hint feedback)
  const normArtist = normalizeText(targetSong.artist);
  if (normArtist.length >= 3 && (normGuess === normArtist || normArtist.includes(normGuess))) {
    return { correct: false, matchType: 'artist_only' };
  }

  return { correct: false, matchType: 'none' };
}

export function getCacheStats() {
  const artistKeys = Object.keys(cacheStore.artists);
  let totalSongs = 0;
  for (const k of artistKeys) {
    totalSongs += (cacheStore.artists[k].songs || []).length;
  }
  return {
    cachedArtists: artistKeys.length,
    cachedSongs: totalSongs,
  };
}

// Warm up popular Thai artists in background on server start
export async function warmupPopularArtists() {
  const priority = [
    'Mirrr', 'BLVCKHEART', 'THE TOYS', 'SARAN', 'Boy Peacemaker', 'Polycat', 'ก้อง ห้วยไร่',
    'Three Man Down', 'Tilly Birds', 'BOWKYLION',
    'Jeff Satur', 'NONT TANONT', 'INK WARUNTORN', 'PUN',
    'Only Monday', 'Fellow Fellow', 'BUS because of you i shine', '4EVE'
  ];
  for (const artist of priority) {
    await fetchSongsByArtist(artist, 25);
  }
  // Also pre-warm mega-hits in small batches so Mega Hits mode starts instantly
  for (let i = 0; i < MEGA_HITS_LIST.length; i += 6) {
    await Promise.all(MEGA_HITS_LIST.slice(i, i + 6).map((h) => fetchExactHitSong(h)));
  }
  const stats = getCacheStats();
  console.log(`🎵 Warmup complete: ${stats.cachedSongs} songs cached across ${stats.cachedArtists} entries.`);
}
