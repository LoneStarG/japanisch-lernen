import { useSyncExternalStore } from 'react'
import { KANA, type Kana, type Script } from '../data/kana'
import { kanjiIn, normalizeJa } from './japanese'

export interface CardState {
  box: number // 0..6 (Leitner-Box)
  due: number // Zeitstempel (ms)
  right: number
  wrong: number
  last?: number
}

export interface Word {
  id: string
  jp: string // Schreibweise (gern mit Kanji)
  kana: string // Lesung in Kana
  kanji?: string // Schreibweise mit Kanji (falls es eine gibt)
  de: string
  note?: string
  topic?: string
  added: number
}

export type AiModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5'

export interface AppState {
  version: 2
  // Vokabeln
  words: Word[]
  learnKanji: string[] // Kanji, die du lernen möchtest
  srs: Record<string, CardState> // w:<id>:m, w:<id>:w, k:<kanji>
  seedSeen: string[] // schon übernommene Einträge aus meine-woerter.json
  ideasHidden: string[] // ausgeblendete Wortvorschläge
  ideasRound: { day: string; n: number } // „Andere Ideen“ am selben Tag
  // KI
  apiKey: string
  model: AiModel
  googleTtsKey: string
  googleVoice: string
  talkSeconds: Record<string, number> // Gesprächszeit pro Tag
  myName: string // dein Name in Katakana (für Übungsgespräche)
  myAge: number
  talkDone: string[] // geschaffte Gesprächsstufen
  // Fortschritt
  xp: number
  streak: number
  lastDay: string
  todayXp: number
  dailyGoal: number
  highscores: Record<string, number>
  // Kana-Ecke (alt)
  script: Script
  unlockedRows: Record<Script, number>
  cards: Record<string, CardState>
}

const KEY = 'japanisch-lernen-v1'
const DAY = 24 * 60 * 60 * 1000
// Tage bis zur nächsten Abfrage je Box: richtig → weiter nach hinten
const INTERVALS = [0, 1, 2, 4, 8, 16, 32]

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const yesterday = () => dayKey(new Date(Date.now() - DAY))

const initial: AppState = {
  version: 2,
  words: [],
  learnKanji: [],
  srs: {},
  seedSeen: [],
  ideasHidden: [],
  ideasRound: { day: '', n: 0 },
  apiKey: '',
  model: 'claude-opus-5-5',
  googleTtsKey: '',
  googleVoice: 'ja-JP-Neural2-B',
  talkSeconds: {},
  myName: 'ミシェル',
  myAge: 25,
  talkDone: [],
  xp: 0,
  streak: 0,
  lastDay: '',
  todayXp: 0,
  dailyGoal: 50,
  highscores: {},
  script: 'hiragana',
  unlockedRows: { hiragana: 1, katakana: 1 },
  cards: {},
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial, ...JSON.parse(raw), version: 2 }
  } catch {
    /* ignorieren */
  }
  return initial
}

let state: AppState = load()
const listeners = new Set<() => void>()

function set(next: AppState) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}
function patch(p: Partial<AppState>) {
  set({ ...state, ...p })
}

export function useStore(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}
export const getState = () => state

// ---------- Wörter ----------

const uid = () => Math.random().toString(36).slice(2, 10)

export function findWord(jp: string, kana: string): Word | undefined {
  return state.words.find((w) => w.jp === jp && normalizeJa(w.kana) === normalizeJa(kana))
}

/** Fügt ein Wort hinzu (doppelte werden ignoriert). Kanji darin kommen auf die Kanji-Lernliste. */
export function addWord(w: Omit<Word, 'id' | 'added'>): Word | null {
  const jp = w.jp.trim()
  const kana = (w.kana || w.jp).trim()
  if (!jp || !w.de.trim() || findWord(jp, kana)) return null
  const word: Word = { ...w, jp, kana, de: w.de.trim(), id: uid(), added: Date.now() }
  const newKanji = kanjiIn(jp).filter((k) => !state.learnKanji.includes(k))
  patch({ words: [word, ...state.words], learnKanji: [...state.learnKanji, ...newKanji] })
  return word
}

export function updateWord(id: string, p: Partial<Word>) {
  patch({ words: state.words.map((w) => (w.id === id ? { ...w, ...p } : w)) })
}

export function deleteWord(id: string) {
  const srs = { ...state.srs }
  delete srs[`w:${id}:m`]
  delete srs[`w:${id}:w`]
  patch({ words: state.words.filter((w) => w.id !== id), srs })
}

/** Liste einfügen: pro Zeile „Schreibung ; Lesung ; Deutsch“ oder „Schreibung ; Deutsch“ */
export function parseWordList(text: string): Omit<Word, 'id' | 'added'>[] {
  return text
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(/\s*[;|\t]\s*|\s+[-–=]\s+/).map((x) => x.trim()))
    .map((p) => (p.length >= 3 ? { jp: p[0], kana: p[1], de: p.slice(2).join(', ') } : { jp: p[0], kana: p[0], de: p[1] ?? '' }))
}

/** Wörter aus public/meine-woerter.json übernehmen (einmalig je Eintrag) */
export async function importSeed() {
  try {
    const res = await fetch('./meine-woerter.json', { cache: 'no-cache' })
    if (!res.ok) return
    const list: { jp: string; kana?: string; de: string; note?: string }[] = await res.json()
    const seen = new Set(state.seedSeen)
    let added = 0
    for (const w of list) {
      const key = `${w.jp}|${w.kana ?? w.jp}`
      if (seen.has(key)) continue
      seen.add(key)
      if (addWord({ jp: w.jp, kana: w.kana ?? w.jp, de: w.de, note: w.note })) added++
    }
    patch({ seedSeen: [...seen] })
    return added
  } catch {
    return 0
  }
}

// ---------- Wortvorschläge ----------

/** Startwert für die Vorschläge: wechselt jeden Tag und bei „Andere Ideen“ */
export function ideasSeed(s: AppState = state): string {
  const d = dayKey()
  return s.ideasRound.day === d ? `${d}#${s.ideasRound.n}` : d
}
export function nextIdeasRound() {
  const d = dayKey()
  patch({ ideasRound: { day: d, n: state.ideasRound.day === d ? state.ideasRound.n + 1 : 1 } })
}
export function hideIdea(key: string) {
  if (!state.ideasHidden.includes(key)) patch({ ideasHidden: [...state.ideasHidden, key] })
}
export function restoreIdeas() {
  patch({ ideasHidden: [] })
}

// ---------- Kanji ----------

export function toggleLearnKanji(k: string) {
  patch({
    learnKanji: state.learnKanji.includes(k) ? state.learnKanji.filter((x) => x !== k) : [...state.learnKanji, k],
  })
}

// ---------- Wiederholung ----------

export function srsAnswer(key: string, correct: boolean) {
  const c = state.srs[key] ?? { box: 0, due: 0, right: 0, wrong: 0 }
  const box = correct ? Math.min(INTERVALS.length - 1, c.box + 1) : 0
  patch({
    srs: {
      ...state.srs,
      [key]: {
        box,
        due: Date.now() + INTERVALS[box] * DAY - 60 * 60 * 1000, // eine Stunde Puffer
        right: c.right + (correct ? 1 : 0),
        wrong: c.wrong + (correct ? 0 : 1),
        last: Date.now(),
      },
    },
  })
}

export type ReviewKind = 'meaning' | 'write' | 'kanji'
export interface ReviewItem {
  key: string
  kind: ReviewKind
  word?: Word
  kanji?: string
}

export function allItems(s: AppState = state): ReviewItem[] {
  const items: ReviewItem[] = []
  for (const w of s.words) {
    items.push({ key: `w:${w.id}:m`, kind: 'meaning', word: w })
    // Schreiben erst, wenn die Bedeutung einmal richtig war
    if ((s.srs[`w:${w.id}:m`]?.right ?? 0) > 0) items.push({ key: `w:${w.id}:w`, kind: 'write', word: w })
  }
  for (const k of s.learnKanji) items.push({ key: `k:${k}`, kind: 'kanji', kanji: k })
  return items
}

export function dueItems(s: AppState = state): ReviewItem[] {
  const now = Date.now()
  return allItems(s).filter((i) => (s.srs[i.key]?.due ?? 0) <= now)
}

/** Fällige zuerst: Falsche (Box 0) vorne, dann nach Fälligkeit */
export function sortDue(items: ReviewItem[], s: AppState = state): ReviewItem[] {
  return [...items].sort((a, b) => {
    const ca = s.srs[a.key], cb = s.srs[b.key]
    const wa = ca ? ca.box : 0.5, wb = cb ? cb.box : 0.5
    return wa - wb || (ca?.due ?? 0) - (cb?.due ?? 0)
  })
}

export function wordStrength(w: Word, s: AppState = state): number {
  return Math.max(s.srs[`w:${w.id}:m`]?.box ?? 0, 0)
}

// ---------- Punkte ----------

export function addXp(amount: number) {
  const t = dayKey()
  let { streak, todayXp } = state
  if (state.lastDay !== t) {
    streak = state.lastDay === yesterday() ? streak + 1 : 1
    todayXp = 0
  }
  patch({ xp: state.xp + amount, todayXp: todayXp + amount, streak, lastDay: t })
}

export function addTalkSeconds(sec: number) {
  const t = dayKey()
  patch({ talkSeconds: { ...state.talkSeconds, [t]: (state.talkSeconds[t] ?? 0) + sec } })
}

export function level(xp: number) {
  const lvl = Math.floor(Math.sqrt(xp / 40)) + 1
  const cur = 40 * (lvl - 1) ** 2
  const next = 40 * lvl ** 2
  return { lvl, progress: (xp - cur) / (next - cur), toNext: next - xp }
}
export const todayXp = (s: AppState = state) => (s.lastDay === dayKey() ? s.todayXp : 0)
export const currentStreak = (s: AppState = state) =>
  s.lastDay === dayKey() || s.lastDay === yesterday() ? s.streak : 0

// ---------- Einstellungen & Sicherung ----------

export function setProfile(p: Partial<Pick<AppState, 'myName' | 'myAge'>>) {
  patch(p)
}
export function markTalkDone(id: string) {
  if (!state.talkDone.includes(id)) patch({ talkDone: [...state.talkDone, id] })
}
/** Steht dieses Wort (gleiche Lesung, bei Mehrdeutigkeit gleiche Schreibweise) schon im Wortschatz? */
export function knowsWord(jp: string, kana: string, s: AppState = state): boolean {
  const k = normalizeJa(kana)
  const same = s.words.filter((w) => normalizeJa(w.kana) === k)
  // さん (Herr/Frau) und 三 (drei) klingen gleich – da muss die Schreibweise passen
  if (k === 'さん') return same.some((w) => (jp === '三') === (w.jp === '三' || w.kanji === '三'))
  return same.length > 0
}

export function setSettings(p: Partial<Pick<AppState, 'apiKey' | 'model' | 'dailyGoal' | 'googleTtsKey' | 'googleVoice'>>) {
  patch(p)
}

export function exportBackup(): string {
  const { apiKey: _omit, googleTtsKey: _omit2, ...rest } = state // eslint-disable-line @typescript-eslint/no-unused-vars
  return JSON.stringify(rest, null, 1)
}

export function importBackup(json: string) {
  const data = JSON.parse(json)
  if (!Array.isArray(data.words)) throw new Error('Keine gültige Sicherung')
  set({ ...initial, ...data, apiKey: state.apiKey, googleTtsKey: state.googleTtsKey, version: 2 })
}

export function resetProgress() {
  set({ ...initial, apiKey: state.apiKey, googleTtsKey: state.googleTtsKey })
}

// ---------- Kana-Ecke ----------

export function setScript(script: Script) {
  patch({ script })
}
export function unlockNextRow(script: Script) {
  const max = Math.max(...KANA[script].map((k) => k.row)) + 1
  patch({ unlockedRows: { ...state.unlockedRows, [script]: Math.min(max, state.unlockedRows[script] + 1) } })
}
export function recordAnswer(k: Kana, correct: boolean) {
  const c = state.cards[k.id] ?? { box: 0, due: 0, right: 0, wrong: 0 }
  const box = correct ? Math.min(5, c.box + 1) : 0
  patch({
    cards: {
      ...state.cards,
      [k.id]: { box, due: Date.now() + INTERVALS[box] * DAY, right: c.right + (correct ? 1 : 0), wrong: c.wrong + (correct ? 0 : 1) },
    },
  })
}
export function saveHighscore(game: string, score: number): boolean {
  if (score <= (state.highscores[game] ?? 0)) return false
  patch({ highscores: { ...state.highscores, [game]: score } })
  return true
}
export function unlockedKana(s: AppState = state, script: Script = s.script): Kana[] {
  return KANA[script].filter((k) => k.row < s.unlockedRows[script])
}
export function dueKana(s: AppState = state): Kana[] {
  const now = Date.now()
  return unlockedKana(s).filter((k) => (s.cards[k.id]?.due ?? 0) <= now)
}
export function mastery(s: AppState = state, script: Script = s.script): number {
  const list = unlockedKana(s, script)
  if (!list.length) return 0
  return list.filter((k) => (s.cards[k.id]?.box ?? 0) >= 2).length / list.length
}

// ---------- Hilfen ----------

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const sample = <T,>(arr: T[], n: number): T[] => shuffle(arr).slice(0, n)

export function choicesFor(k: Kana, pool: Kana[], n = 4): Kana[] {
  const others = pool.filter((x) => x.id !== k.id)
  const all = others.length >= n - 1 ? others : KANA[k.script].filter((x) => x.id !== k.id)
  return shuffle([k, ...sample(all, n - 1)])
}
