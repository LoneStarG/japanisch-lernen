import raw from './kanji.json'

export interface KanjiInfo {
  r: number // Rang (Durchschnitt aus 5 Häufigkeitsquellen)
  k: string
  de?: string
  en: string
  on: string[]
  kun: string[]
  s: number // Striche
  jlpt: number | null
  q: number[] // Rang je Quelle: News, Aozora, Wikipedia, Twitter, KANJIDIC
  ex?: [string, string, string] // Beispielwort: Schreibung, Lesung, Deutsch
}

export const KANJI = raw as KanjiInfo[]
export const KANJI_BY_CHAR = new Map(KANJI.map((k) => [k.k, k]))
export const SOURCES = [
  'Nachrichten (2023)',
  'Aozora-Bücher (2023)',
  'Wikipedia (2023)',
  'Twitter (2015)',
  'KANJIDIC / Mainichi-Zeitung',
]

export const meaning = (k: KanjiInfo) => k.de ?? k.en
