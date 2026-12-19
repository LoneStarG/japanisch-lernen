import { useSyncExternalStore } from 'react'
import { KANA, type Kana, type Script } from '../data/kana'

export interface CardState {
  box: number // 0..5 (Leitner-Box)
  due: number // Zeitstempel (ms)
  right: number
  wrong: number
}

export interface AppState {
  version: 1
  script: Script
  unlockedRows: Record<Script, number> // Anzahl freigeschalteter Reihen
  cards: Record<string, CardState>
  xp: number
  streak: number
  lastDay: string // YYYY-MM-DD
  todayXp: number
  dailyGoal: number
  highscores: Record<string, number>
}

const KEY = 'japanisch-lernen-v1'
const DAY = 24 * 60 * 60 * 1000
const INTERVALS = [0, 1, 2, 4, 8, 16] // Tage pro Box

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function yesterday(): string {
  const d = new Date(Date.now() - DAY)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const initial: AppState = {
  version: 1,
  script: 'hiragana',
  unlockedRows: { hiragana: 1, katakana: 1 },
  cards: {},
  xp: 0,
  streak: 0,
  lastDay: '',
  todayXp: 0,
  dailyGoal: 50,
  highscores: {},
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial, ...JSON.parse(raw) }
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

export function useStore(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export function getState() {
  return state
}

export function setScript(script: Script) {
  set({ ...state, script })
}

export function unlockNextRow(script: Script) {
  const max = Math.max(...KANA[script].map((k) => k.row)) + 1
  set({
    ...state,
    unlockedRows: { ...state.unlockedRows, [script]: Math.min(max, state.unlockedRows[script] + 1) },
  })
}

export function setDailyGoal(dailyGoal: number) {
  set({ ...state, dailyGoal })
}

/** Punkte gutschreiben und Tages-Serie pflegen */
export function addXp(amount: number) {
  const t = today()
  let { streak, todayXp } = state
  if (state.lastDay !== t) {
    streak = state.lastDay === yesterday() ? streak + 1 : 1
    todayXp = 0
  }
  set({ ...state, xp: state.xp + amount, todayXp: todayXp + amount, streak, lastDay: t })
}

/** Ergebnis einer Abfrage für die Wiederholung speichern */
export function recordAnswer(k: Kana, correct: boolean) {
  const c = state.cards[k.id] ?? { box: 0, due: 0, right: 0, wrong: 0 }
  const box = correct ? Math.min(5, c.box + 1) : 0
  const next: CardState = {
    box,
    due: Date.now() + INTERVALS[box] * DAY,
    right: c.right + (correct ? 1 : 0),
    wrong: c.wrong + (correct ? 0 : 1),
  }
  set({ ...state, cards: { ...state.cards, [k.id]: next } })
}

export function saveHighscore(game: string, score: number): boolean {
  if (score <= (state.highscores[game] ?? 0)) return false
  set({ ...state, highscores: { ...state.highscores, [game]: score } })
  return true
}

export function resetProgress() {
  set(initial)
}

// ---------- Ableitungen ----------

export function unlockedKana(s: AppState = state, script: Script = s.script): Kana[] {
  return KANA[script].filter((k) => k.row < s.unlockedRows[script])
}

export function dueKana(s: AppState = state): Kana[] {
  const now = Date.now()
  return unlockedKana(s).filter((k) => (s.cards[k.id]?.due ?? 0) <= now)
}

/** Anteil der freigeschalteten Zeichen, die schon „sitzen“ (Box ≥ 2) */
export function mastery(s: AppState = state, script: Script = s.script): number {
  const list = unlockedKana(s, script)
  if (!list.length) return 0
  return list.filter((k) => (s.cards[k.id]?.box ?? 0) >= 2).length / list.length
}

export function level(xp: number) {
  const lvl = Math.floor(Math.sqrt(xp / 40)) + 1
  const cur = 40 * (lvl - 1) ** 2
  const next = 40 * lvl ** 2
  return { lvl, progress: (xp - cur) / (next - cur), toNext: next - xp }
}

export function todayXp(s: AppState = state) {
  return s.lastDay === today() ? s.todayXp : 0
}

export function currentStreak(s: AppState = state) {
  return s.lastDay === today() || s.lastDay === yesterday() ? s.streak : 0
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

export function sample<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n)
}

/** Antwortmöglichkeiten: richtige + ähnliche/zufällige falsche */
export function choicesFor(k: Kana, pool: Kana[], n = 4): Kana[] {
  const others = pool.filter((x) => x.id !== k.id)
  const all = others.length >= n - 1 ? others : KANA[k.script].filter((x) => x.id !== k.id)
  return shuffle([k, ...sample(all, n - 1)])
}
