import raw from './core.json'

export interface CoreWord {
  t: string // Thema
  jp: string
  kana: string
  de: string
}
export const CORE = raw as { words: CoreWord[]; sentences: CoreWord[] }
export const TOPICS = [...new Set(CORE.words.map((w) => w.t))]
