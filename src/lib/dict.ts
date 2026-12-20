// Offline-Wörterbuch: die ~22.700 häufigen Einträge aus JMdict (EDRDG, CC BY-SA 4.0)
// mit deutschen Bedeutungen (sonst englisch). Wird beim ersten Gebrauch geladen.
import { isJapanese, katakanaToHiragana, romajiToHiragana } from './japanese'
import { KANJI_BY_CHAR } from '../data/kanji'
import { CORE } from '../data/core'

const CORE_KEYS = new Set(CORE.words.map((w) => w.jp))

/** Kleinere Zahl = gebräuchlicher (Grundwortschatz zuerst, dann nach Kanji-Häufigkeit) */
function score(e: Entry): number {
  if (e.kanji.some((k) => CORE_KEYS.has(k)) || e.kana.some((k) => CORE_KEYS.has(k))) return -1
  if (!e.kanji.length || e.uk) return 300
  const chars = [...e.kanji[0]].filter((c) => KANJI_BY_CHAR.has(c) || /[\u4e00-\u9faf]/.test(c))
  if (!chars.length) return 300
  return Math.max(...chars.map((c) => KANJI_BY_CHAR.get(c)?.r ?? 3000))
}
const byScore = (a: Entry, b: Entry) => score(a) - score(b)

export interface Entry {
  kanji: string[]
  kana: string[]
  de: string
  en: string
  uk: boolean // wird meist in Kana geschrieben
}

type Raw = [string[], string[], string, string, number]

let entries: Entry[] | null = null
let loading: Promise<Entry[]> | null = null
const byKana = new Map<string, Entry[]>()
const byKanji = new Map<string, Entry[]>()

function push(map: Map<string, Entry[]>, key: string, e: Entry) {
  const l = map.get(key)
  if (l) l.push(e)
  else map.set(key, [e])
}

export function loadDict(): Promise<Entry[]> {
  if (entries) return Promise.resolve(entries)
  if (!loading) {
    loading = fetch('./woerterbuch.json')
      .then((r) => r.json())
      .then((raw: Raw[]) => {
        entries = raw.map(([kanji, kana, de, en, uk]) => ({ kanji, kana, de, en, uk: !!uk }))
        for (const e of entries) {
          e.kana.forEach((k) => push(byKana, katakanaToHiragana(k), e))
          e.kanji.forEach((k) => push(byKanji, k, e))
        }
        return entries
      })
  }
  return loading
}

/** Übliche Schreibweise eines Eintrags */
export function writing(e: Entry): string {
  return e.uk || !e.kanji.length ? e.kana[0] : e.kanji[0]
}
export const meaningOf = (e: Entry) => (e.de || e.en).split('; ').slice(0, 3).join('; ')

/** Sucht in jeder Eingabeform: Romaji, Hiragana, Katakana, Kanji oder Deutsch */
export async function lookup(query: string, max = 8): Promise<Entry[]> {
  const q = query.trim()
  if (!q) return []
  await loadDict()
  const out: Entry[] = []
  const add = (l?: Entry[]) => l?.forEach((e) => !out.includes(e) && out.push(e))

  const jaInput = isJapanese(q)
  if (jaInput) {
    add(byKanji.get(q))
    add([...(byKana.get(katakanaToHiragana(q)) ?? [])].sort(byScore))
  }
  // Romaji → Hiragana
  if (!jaInput && /^[a-zA-Z' -]+$/.test(q)) {
    const h = romajiToHiragana(q.replace(/\s+/g, '').toLowerCase())
    if (isJapanese(h) && !/[a-z]/.test(h)) add([...(byKana.get(h) ?? [])].sort(byScore))
  }
  // Deutsche (oder englische) Bedeutung
  if (!jaInput && q.length >= 2) {
    const lc = q.toLowerCase()
    const exact: Entry[] = [], starts: Entry[] = [], word: Entry[] = []
    const re = new RegExp(`(^|[^a-zäöüß])${lc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-zäöüß]|$)`)
    for (const e of entries!) {
      const parts = (e.de || e.en).toLowerCase().split('; ')
      if (parts.some((p) => p === lc || p.replace(/^\(.*?\)\s*/, '') === lc)) exact.push(e)
      else if (parts.some((p) => p.startsWith(lc))) starts.push(e)
      else if (re.test(meaningOf(e).toLowerCase())) word.push(e)
      if (exact.length > max) break
    }
    const short = (a: Entry, b: Entry) => byScore(a, b) || writing(a).length - writing(b).length
    add(exact.sort(short))
    add(starts.sort(short))
    add(word.sort(short))
  }
  // Anfang passt (z. B. beim Tippen)
  if (out.length < max && jaInput) {
    const h = katakanaToHiragana(q)
    for (const [k, l] of byKana) {
      if (k.startsWith(h) && k !== h) add(l)
      if (out.length >= max) break
    }
  }
  return out.slice(0, max)
}

// ---------- Kana → Romaji ----------

const ROMA: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゔ: 'vu', '、': ', ', '。': '. ', '？': '? ', '！': '! ', ' ': ' ',
}

/**
 * Setzt Leerzeichen zwischen Wörter, wo feste Ausdrücke zusammengeschrieben sind
 * (z. B. ありがとうございます → ありがとう ございます). Japanisch selbst kennt keine Leerzeichen,
 * aber in Romaji trennt man die Wörter.
 */
export function spaceWords(kana: string): string {
  if (/\s/.test(kana.trim())) return kana.trim()
  return kana
    .trim()
    .replace(/(.)(ございま(?:す|した|せん))/g, '$1 $2')
    .replace(/(.)(くださ(?:い|いませ))(?=$|[、。？！?!])/g, '$1 $2')
    .replace(/おねがい(し(?:ます|ました|ません|て))/g, 'おねがい $1')
    .replace(/よろしくおねがい/g, 'よろしく おねがい')
    .replace(/(..)(でした|です|ではありません|じゃありません|じゃない)(か|ね|よ)?(?=$|[、。？！?!])/g, (_, a, b, c) => `${a} ${b}${c ? ' ' + c : ''}`)
    .replace(/(..)する$/, (m, a) => (a === 'あい' || a === 'ばく' ? m : `${a} する`))
    .replace(/\s+/g, ' ')
}

const PARTICLE: Record<string, string> = { は: 'wa', へ: 'e', を: 'o' }

/** Kana → Romaji, Wörter durch Leerzeichen getrennt */
export function kanaToRomaji(input: string): string {
  return spaceWords(input)
    .split(/(\s+|[、。？！?!])/)
    .map((t) => PARTICLE[katakanaToHiragana(t)] ?? romajiOf(t))
    .join('')
    .replace(/\s*([,.?!])\s*/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim()
}

function romajiOf(input: string): string {
  // こんにちは / こんばんは: das は wird „wa“ gesprochen
  const s = katakanaToHiragana(input).replace(/(こんにち|こんばん)は$/, '$1わ')
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    const next = s[i + 1]
    if (c === 'っ') {
      const r = ROMA[next] ?? ''
      out += r.startsWith('ch') ? 't' : r[0] ?? ''
      continue
    }
    if (c === 'ー') {
      out += out.slice(-1)
      continue
    }
    if (next && 'ゃゅょ'.includes(next)) {
      const base = ROMA[c] ?? c
      const y = { ゃ: 'a', ゅ: 'u', ょ: 'o' }[next as 'ゃ']
      out += /^(sh|ch|j)/.test(base) ? base.slice(0, -1) + y : base.slice(0, -1) + 'y' + y
      i++
      continue
    }
    if (next && 'ぁぃぅぇぉ'.includes(next) && ROMA[c] && c !== 'ん') {
      // シェ → she, ティ → ti, ファ → fa
      const base = ROMA[c]
      const v = ROMA[next]
      out += /^(sh|ch|j|ts|f)/.test(base) ? base.replace(/[aiueo]$/, '') + v : base.length > 1 ? base[0] + v : base + v
      i++
      continue
    }
    if (c === 'ん' && next && /[あいうえおやゆよ]/.test(next)) {
      out += "n'"
      continue
    }
    out += ROMA[c] ?? c
  }
  return out
}
