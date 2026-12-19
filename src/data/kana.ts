export type Script = 'hiragana' | 'katakana'

export interface Kana {
  id: string // z. B. "h-ka"
  char: string
  romaji: string
  alts: string[] // weitere akzeptierte Schreibweisen
  row: number
  script: Script
  hint?: string
}

// [romaji, hiragana, katakana, Eselsbrücke Hiragana, Eselsbrücke Katakana, Alternativen]
type Raw = [string, string, string, string, string, string[]?]

export const ROW_NAMES = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'n']

const ROWS: Raw[][] = [
  [
    ['a', 'あ', 'ア', 'Ein „A“ mit Schnörkel: Apfel am Ast', 'Eine Axt, die nach unten zeigt'],
    ['i', 'い', 'イ', 'Zwei Striche wie „ii“ – zwei Igel nebeneinander', 'Ein schräges „I“ mit Nase'],
    ['u', 'う', 'ウ', 'Ein Mund, der „uuu“ macht, mit Strich darüber', 'Ein Hut (Dach) über einem „U“'],
    ['e', 'え', 'エ', 'Ein exotischer Vogel mit Haube', 'Wie ein „I“-Träger – „E“ wie Eisen'],
    ['o', 'お', 'オ', 'Ein „O“-Golfspieler mit Ball', 'Ein Opa mit Stock'],
  ],
  [
    ['ka', 'か', 'カ', 'Ein Karateka, der mit der Hand schlägt', 'Wie か, nur ohne den kleinen Strich'],
    ['ki', 'き', 'キ', 'Ein Schlüssel (Key) mit Bart', 'Ein Schlüssel ohne Rundung'],
    ['ku', 'く', 'ク', 'Ein Kuckucksschnabel, der ruft', 'Ein Kuckuck mit Kopf oben'],
    ['ke', 'け', 'ケ', 'Ein Kegel neben einem Kerl', 'Ein schiefes „K“ mit Kerbe'],
    ['ko', 'こ', 'コ', 'Zwei Koi-Fische übereinander', 'Eine eckige Kommode'],
  ],
  [
    ['sa', 'さ', 'サ', 'Ein Samurai mit Schwert-Kreuz', 'Ein Sattel auf zwei Beinen'],
    ['shi', 'し', 'シ', 'Ein Angelhaken – „she“ fischt', 'Striche liegen flach, langer Strich geht nach oben (anders als ツ)', ['si']],
    ['su', 'す', 'ス', 'Eine Schlaufe wie eine Nudel bei der Suppe', 'Ein Skispringer'],
    ['se', 'せ', 'セ', 'Ein Segelboot mit Mast', 'Wie せ ohne den unteren Bogen'],
    ['so', 'そ', 'ソ', 'Ein Zickzack wie eine Sohle', 'Beide Striche laufen von oben nach unten (anders als ン)'],
  ],
  [
    ['ta', 'た', 'タ', 'Ein „t“ und ein „a“ zusammengesteckt', 'Wie ク mit einem Strich – ein Tacker'],
    ['chi', 'ち', 'チ', 'Eine Cheerleaderin mit Rundung – „chi“', 'Ein Chi-Baum mit Ast', ['ti']],
    ['tsu', 'つ', 'ツ', 'Eine Tsunami-Welle', 'Striche stehen senkrecht, langer Strich geht nach unten (anders als シ)', ['tu']],
    ['te', 'て', 'テ', 'Ein T, das sich nach unten biegt', 'Ein Tisch mit Bein'],
    ['to', 'と', 'ト', 'Ein Zeh (toe) mit Splitter', 'Ein Totem-Pfahl mit Ast'],
  ],
  [
    ['na', 'な', 'ナ', 'Eine Nonne kniet am Kreuz', 'Ein Kreuz – „Nadel“ steckt drin'],
    ['ni', 'に', 'ニ', 'Ein Knie neben zwei Strichen', 'Zwei Striche wie die Zahl 2 (ni)'],
    ['nu', 'ぬ', 'ヌ', 'Nudeln mit Schlaufe', 'Ein Nudelholz mit Kreuz'],
    ['ne', 'ね', 'ネ', 'Eine Katze (neko) mit Schwanzschnörkel', 'Eine Nervensäge mit Hut'],
    ['no', 'の', 'ノ', 'Ein „No“-Schild, durchgestrichener Kreis', 'Ein einzelner Schrägstrich – „no“'],
  ],
  [
    ['ha', 'は', 'ハ', 'Ein Haus mit „H“ und „a“', 'Zwei Striche wie ein Lachen „ha“'],
    ['hi', 'ひ', 'ヒ', 'Ein grinsender Mund „hihi“', 'Ein Heel (Absatz)'],
    ['fu', 'ふ', 'フ', 'Der Berg Fuji mit Wolken', 'Ein Fahnen-Haken', ['hu']],
    ['he', 'へ', 'ヘ', 'Ein Hügel (Hill) – in beiden Schriften fast gleich', 'Ein Hügel – fast wie へ'],
    ['ho', 'ほ', 'ホ', 'Ein Hotel mit zwei Etagen', 'Ein Holzkreuz mit Beinen'],
  ],
  [
    ['ma', 'ま', 'マ', 'Eine Mama mit Haarschleife', 'Ein Mund, der „mmm“ macht'],
    ['mi', 'み', 'ミ', 'Eine 21 mit Schwung – „mi“ wie Mitte', 'Drei Striche – „mi-mi-mi“ singen'],
    ['mu', 'む', 'ム', 'Eine Kuh, die „muh“ macht', 'Eine Kuhnase'],
    ['me', 'め', 'メ', 'Ein Auge (me) mit Wimper', 'Ein X wie ein zugekniffenes Auge'],
    ['mo', 'も', 'モ', 'Ein Angelhaken mit mehr (more) Schnur', 'Wie も, nur eckig'],
  ],
  [
    ['ya', 'や', 'ヤ', 'Ein Yak mit Hörnern', 'Ein Yak von der Seite'],
    ['yu', 'ゆ', 'ユ', 'Ein Fisch mit Schwanz (Unique)', 'Ein „U“ auf der Seite'],
    ['yo', 'よ', 'ヨ', 'Ein Yo-Yo an der Schnur', 'Ein umgedrehtes E – „Yo“'],
  ],
  [
    ['ra', 'ら', 'ラ', 'Ein Rapper mit Kappe', 'Ein Rabe mit Kopf'],
    ['ri', 'り', 'リ', 'Zwei Riedgras-Halme', 'Fast wie り, nur gerader'],
    ['ru', 'る', 'ル', 'Eine Route mit Schleife am Ende', 'Zwei Wurzeln (roots)'],
    ['re', 'れ', 'レ', 'Ein Rennläufer mit Schwung', 'Ein Haken – wie ein „L“ zurück (re)'],
    ['ro', 'ろ', 'ロ', 'Wie る, aber ohne Schleife – offene Route', 'Ein Quadrat – Roboterkopf'],
  ],
  [
    ['wa', 'わ', 'ワ', 'Ein Wal mit Schwanz', 'Ein Wasserhahn'],
    ['wo', 'を', 'ヲ', 'Ein Wok mit Griff (meist „o“ gesprochen)', 'Ein Wolf-Profil', ['o']],
  ],
  [
    ['n', 'ん', 'ン', 'Ein kleines „n“ mit Schwung', 'Langer Strich geht von unten nach oben (anders als ソ)', ['nn']],
  ],
]

function build(script: Script): Kana[] {
  return ROWS.flatMap((row, r) =>
    row.map(([romaji, h, k, hh, kh, alts]) => ({
      id: `${script[0]}-${romaji}`,
      char: script === 'hiragana' ? h : k,
      romaji,
      alts: alts ?? [],
      row: r,
      script,
      hint: script === 'hiragana' ? hh : kh,
    })),
  )
}

export const KANA: Record<Script, Kana[]> = {
  hiragana: build('hiragana'),
  katakana: build('katakana'),
}

export function isCorrect(k: Kana, input: string): boolean {
  const v = input.trim().toLowerCase()
  return v === k.romaji || k.alts.includes(v)
}
