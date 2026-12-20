// Gesprächsstufen für Anfänger: Jede Stufe bringt die Wörter mit, die man dafür braucht,
// und ein kurzes Übungsgespräch, das nur diese (und frühere) Wörter benutzt.
// {name} = dein Name in Katakana, {age} = dein Alter („にじゅうご さい“)

export interface TalkWord {
  jp: string
  kana: string
  de: string
}

export interface TalkStep {
  ai: string // was dein Gegenüber sagt (Kana, Wörter mit Leerzeichen getrennt)
  aiDe: string
  answer?: string // Musterantwort
  answerDe?: string
  /** Jede Gruppe muss vorkommen (eine der Varianten genügt) */
  need?: string[][]
}

export interface TalkLevel {
  id: string
  title: string
  goal: string
  words: TalkWord[]
  steps: TalkStep[]
}

export const TALK_LEVELS: TalkLevel[] = [
  {
    id: 'hallo',
    title: 'Hallo sagen',
    goal: 'Begrüßen und „freut mich“ sagen',
    words: [
      { jp: 'こんにちは', kana: 'こんにちは', de: 'hallo / guten Tag' },
      { jp: 'はじめまして', kana: 'はじめまして', de: 'freut mich (beim ersten Treffen)' },
      { jp: 'よろしくお願いします', kana: 'よろしく おねがい します', de: 'auf gute Bekanntschaft / bitte' },
    ],
    steps: [
      { ai: 'こんにちは。', aiDe: 'Hallo!', answer: 'こんにちは。', answerDe: 'Hallo!', need: [['こんにちわ', '今日は']] },
      { ai: 'はじめまして。', aiDe: 'Freut mich (wir treffen uns zum ersten Mal).', answer: 'はじめまして。', answerDe: 'Freut mich.', need: [['はじめまして', '初めまして']] },
      { ai: 'よろしく おねがい します。', aiDe: 'Auf gute Bekanntschaft.', answer: 'よろしく おねがい します。', answerDe: 'Auf gute Bekanntschaft.', need: [['よろしく']] },
    ],
  },
  {
    id: 'name',
    title: 'Wie heißt du?',
    goal: 'Sich mit Namen vorstellen',
    words: [
      { jp: '私', kana: 'わたし', de: 'ich' },
      { jp: 'は', kana: 'は', de: 'Partikel „was … angeht“ (gesprochen: wa)' },
      { jp: 'です', kana: 'です', de: 'bin / ist / sind (höflich)' },
      { jp: 'お名前', kana: 'おなまえ', de: 'Ihr Name (höflich)' },
      { jp: '何', kana: 'なん', de: 'was' },
      { jp: 'か', kana: 'か', de: 'Fragepartikel (wie ein Fragezeichen)' },
      { jp: 'さん', kana: 'さん', de: 'Herr / Frau (hinter dem Namen)' },
    ],
    steps: [
      { ai: 'はじめまして。わたし は ユキ です。', aiDe: 'Freut mich. Ich bin Yuki.', answer: 'はじめまして。わたし は {name} です。', answerDe: 'Freut mich. Ich bin {name}.', need: [['わたし', '私'], ['です']] },
      { ai: 'おなまえ は なん です か。', aiDe: 'Wie ist Ihr Name? (Was ist Ihr Name?)', answer: '{name} です。', answerDe: 'Ich bin {name}.', need: [['です']] },
      { ai: '{name} さん、よろしく おねがい します。', aiDe: '{name}, auf gute Bekanntschaft.', answer: 'よろしく おねがい します。', answerDe: 'Auf gute Bekanntschaft.', need: [['よろしく']] },
    ],
  },
  {
    id: 'alter',
    title: 'Wie alt bist du?',
    goal: 'Zahlen und das eigene Alter',
    words: [
      { jp: '一', kana: 'いち', de: 'eins' },
      { jp: '二', kana: 'に', de: 'zwei' },
      { jp: '三', kana: 'さん', de: 'drei' },
      { jp: '四', kana: 'よん', de: 'vier' },
      { jp: '五', kana: 'ご', de: 'fünf' },
      { jp: '六', kana: 'ろく', de: 'sechs' },
      { jp: '七', kana: 'なな', de: 'sieben' },
      { jp: '八', kana: 'はち', de: 'acht' },
      { jp: '九', kana: 'きゅう', de: 'neun' },
      { jp: '十', kana: 'じゅう', de: 'zehn (25 = にじゅうご: zwei-zehn-fünf)' },
      { jp: '歳', kana: 'さい', de: '… Jahre alt' },
      { jp: '何歳', kana: 'なんさい', de: 'wie alt?' },
    ],
    steps: [
      { ai: 'こんにちは、{name} さん。', aiDe: 'Hallo, {name}!', answer: 'こんにちは。', answerDe: 'Hallo!', need: [['こんにちわ', '今日は']] },
      { ai: 'なんさい です か。', aiDe: 'Wie alt bist du?', answer: '{age} です。', answerDe: 'Ich bin {ageDe} Jahre alt.', need: [['さい', '歳', '才']] },
      { ai: 'わたし は にじゅう さい です。', aiDe: 'Ich bin 20 Jahre alt.', answer: 'わたし は {age} です。', answerDe: 'Ich bin {ageDe} Jahre alt.', need: [['さい', '歳', '才']] },
    ],
  },
  {
    id: 'herkunft',
    title: 'Woher kommst du?',
    goal: 'Land und Nationalität, ja und nein',
    words: [
      { jp: 'はい', kana: 'はい', de: 'ja' },
      { jp: 'いいえ', kana: 'いいえ', de: 'nein' },
      { jp: 'どこ', kana: 'どこ', de: 'wo' },
      { jp: 'お国', kana: 'おくに', de: 'Ihr Land (höflich)' },
      { jp: 'ドイツ', kana: 'ドイツ', de: 'Deutschland' },
      { jp: '日本', kana: 'にほん', de: 'Japan' },
      { jp: '人', kana: 'じん', de: '…er (Nationalität: ドイツじん = Deutscher)' },
    ],
    steps: [
      { ai: 'おくに は どこ です か。', aiDe: 'Woher kommst du? (Wo ist dein Land?)', answer: 'ドイツ です。', answerDe: 'Deutschland.', need: [['ドイツ', 'どいつ']] },
      { ai: 'にほんじん です か。', aiDe: 'Bist du Japaner?', answer: 'いいえ、ドイツじん です。', answerDe: 'Nein, ich bin Deutscher.', need: [['いいえ', 'いえ']] },
      { ai: 'わたし は にほんじん です。', aiDe: 'Ich bin Japanerin.', answer: 'はい。わたし は ドイツじん です。', answerDe: 'Ja. Ich bin Deutscher.', need: [['ドイツ', 'どいつ']] },
    ],
  },
  {
    id: 'moegen',
    title: 'Was magst du?',
    goal: 'Sagen, was man gern mag',
    words: [
      { jp: '好き', kana: 'すき', de: 'mögen / gern haben' },
      { jp: 'が', kana: 'が', de: 'Partikel (bei すき: „… mag ich“)' },
      { jp: '何', kana: 'なに', de: 'was (vor が, を)' },
      { jp: '寿司', kana: 'すし', de: 'Sushi' },
      { jp: 'ラーメン', kana: 'ラーメン', de: 'Ramen (Nudelsuppe)' },
      { jp: 'も', kana: 'も', de: 'auch' },
    ],
    steps: [
      { ai: 'すし が すき です か。', aiDe: 'Magst du Sushi?', answer: 'はい、すき です。', answerDe: 'Ja, mag ich.', need: [['すき', '好き']] },
      { ai: 'なに が すき です か。', aiDe: 'Was magst du?', answer: 'ラーメン が すき です。', answerDe: 'Ich mag Ramen.', need: [['すき', '好き']] },
      { ai: 'わたし も ラーメン が すき です。', aiDe: 'Ich mag auch Ramen.', answer: 'わたし も すき です。', answerDe: 'Ich mag es auch.', need: [['も'], ['すき', '好き']] },
    ],
  },
  {
    id: 'tschuess',
    title: 'Danke und tschüss',
    goal: 'Das Gespräch freundlich beenden',
    words: [
      { jp: 'ありがとう', kana: 'ありがとう', de: 'danke' },
      { jp: 'ございます', kana: 'ございます', de: 'macht es höflich: ありがとう ございます = vielen Dank' },
      { jp: 'じゃあ', kana: 'じゃあ', de: 'also dann' },
      { jp: 'また', kana: 'また', de: 'wieder' },
      { jp: 'ね', kana: 'ね', de: 'gell / nicht wahr (また ね = bis dann)' },
      { jp: 'さようなら', kana: 'さようなら', de: 'auf Wiedersehen' },
    ],
    steps: [
      { ai: '{name} さん、ありがとう。', aiDe: 'Danke, {name}!', answer: 'ありがとう ございます。', answerDe: 'Vielen Dank.', need: [['ありがとう', '有難う', 'ありがと']] },
      { ai: 'じゃあ、また ね。', aiDe: 'Also dann, bis bald!', answer: 'さようなら。', answerDe: 'Auf Wiedersehen.', need: [['さようなら', 'さよなら', 'また', 'じゃあ', 'じゃ']] },
    ],
  },
]

/** Zusammengesetztes Gespräch aus allen Stufen */
export const FULL_TALK: TalkLevel = {
  id: 'alles',
  title: 'Ganzes Kennenlern-Gespräch',
  goal: 'Alle Stufen am Stück',
  words: [],
  steps: [
    TALK_LEVELS[0].steps[0],
    TALK_LEVELS[1].steps[0],
    TALK_LEVELS[1].steps[1],
    TALK_LEVELS[2].steps[1],
    TALK_LEVELS[3].steps[0],
    TALK_LEVELS[4].steps[1],
    TALK_LEVELS[5].steps[0],
    TALK_LEVELS[5].steps[1],
  ],
}

const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']

/** Alter als Kana: 25 → にじゅうごさい, 18 → じゅうはっさい */
export function ageKana(n: number): string {
  const t = Math.floor(n / 10)
  const o = n % 10
  const tens = t === 0 ? '' : t === 1 ? 'じゅう' : ONES[t] + 'じゅう'
  if (o === 0) return (tens.slice(0, -1) + 'っ') + 'さい' // じゅっさい, にじゅっさい
  if (o === 1) return tens + 'いっさい'
  if (o === 8) return tens + 'はっさい'
  return tens + ONES[o] + 'さい'
}

export function fill(text: string, name: string, age: number): string {
  return text
    .replace(/\{name\}/g, name || 'ミシェル')
    .replace(/\{ageDe\}/g, String(age))
    .replace(/\{age\}/g, ageKana(age))
}
