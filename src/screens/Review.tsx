import { useEffect, useMemo, useRef, useState } from 'react'
import { CORE } from '../data/core'
import { KANJI, KANJI_BY_CHAR, meaning } from '../data/kanji'
import { romajiToHiragana, sameJa } from '../lib/japanese'
import { kanaToRomaji } from '../lib/dict'
import { canSpeak, speak } from '../lib/speech'
import {
  addXp,
  allItems,
  dueItems,
  getState,
  sample,
  shuffle,
  sortDue,
  srsAnswer,
  type ReviewItem,
} from '../lib/store'
import { Jp, Picture, SpeakBtn } from './common'
import { BILD } from '../bilder'
import StrokeOrder from './StrokeOrder'

const SESSION = 25

type Variant = 'meaning' | 'listen' | 'write' | 'kanji'

interface Q {
  item: ReviewItem
  variant: Variant
  retry?: boolean
}

function makeQueue(extra: boolean): Q[] {
  const s = getState()
  let items = sortDue(dueItems(s), s).slice(0, SESSION)
  if (!items.length && extra) {
    // Extra-Runde: die schwächsten Karten
    items = sortDue(allItems(s), s).slice(0, 10)
  }
  return shuffle(items).map((item) => ({
    item,
    variant:
      item.kind === 'meaning' && canSpeak() && Math.random() < 0.3
        ? 'listen'
        : item.kind === 'meaning'
          ? 'meaning'
          : item.kind,
  }))
}

function meaningChoices(correct: string): string[] {
  const s = getState()
  const pool = [...new Set([...s.words.map((w) => w.de), ...CORE.words.map((w) => w.de)])].filter((d) => d !== correct)
  return shuffle([correct, ...sample(pool, 3)])
}

function kanjiChoices(k: string): string[] {
  const info = KANJI_BY_CHAR.get(k)
  const right = info ? meaning(info) : '?'
  const pool = KANJI.slice(0, 400).filter((x) => x.k !== k && x.de).map((x) => x.de!)
  return shuffle([right, ...sample(pool, 3)])
}

export default function Review({ onDone }: { onDone: () => void }) {
  const [queue, setQueue] = useState<Q[]>(() => makeQueue(false))
  const [idx, setIdx] = useState(0)
  const [answered, setAnswered] = useState<null | { ok: boolean; picked?: string }>(null)
  const [input, setInput] = useState('')
  const [stats, setStats] = useState({ right: 0, wrong: 0 })
  const [showStrokes, setShowStrokes] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)


  const q = queue[idx]
  useEffect(() => {
    if (q?.variant === 'listen' && q.item.word) {
      const t = setTimeout(() => speak(q.item.word!.kana), 300)
      return () => clearTimeout(t)
    }
  }, [q])
  const choices = useMemo(() => {
    if (!q) return []
    if (q.variant === 'kanji') return kanjiChoices(q.item.kanji!)
    if (q.variant === 'meaning' || q.variant === 'listen') return meaningChoices(q.item.word!.de)
    return []
  }, [q])

  if (!queue.length) {
    return (
      <div className="center-box">
        <Picture img={BILD.leer} />
        <p className="big">Nichts fällig</p>
        {getState().words.length || getState().learnKanji.length ? (
          <>
            <p className="muted">Deine Wiederholung für heute ist erledigt. Lust auf eine Extra-Runde mit deinen schwächsten Karten?</p>
            <button
              className="primary"
              onClick={() => {
                setQueue(makeQueue(true))
              }}
            >
              Extra-Runde
            </button>
          </>
        ) : (
          <p className="muted">Füge unter „Wörter“ oder „Tipps“ zuerst Vokabeln hinzu.</p>
        )}
        <button onClick={onDone}>Zurück</button>
      </div>
    )
  }

  if (!q) {
    return (
      <div className="center-box">
        <Picture img={BILD.geschafft} />
        <p className="big">Geschafft!</p>
        <p>
          {stats.right} richtig · {stats.wrong} falsch
        </p>
        <p className="muted small">Falsche Karten kommen morgen wieder, richtige erst in ein paar Tagen.</p>
        <button className="primary" onClick={onDone}>
          Fertig
        </button>
      </div>
    )
  }

  const finish = (ok: boolean, picked?: string) => {
    if (answered) return
    setAnswered({ ok, picked })
    if (!q.retry) srsAnswer(q.item.key, ok)
    if (ok) addXp(q.retry ? 2 : q.variant === 'write' ? 8 : 5)
    setStats((s) => ({ right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }))
    if (!ok) setQueue((qq) => [...qq, { ...q, retry: true }]) // gleich nochmal am Ende
    const w = q.item.word
    if (w) speak(w.kana)
  }

  const next = () => {
    setAnswered(null)
    setInput('')
    setShowStrokes(false)
    setIdx((i) => i + 1)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const w = q.item.word
  const kinfo = q.item.kanji ? KANJI_BY_CHAR.get(q.item.kanji) : undefined
  const preview = /[a-z]/i.test(input) ? romajiToHiragana(input) : ''

  return (
    <div className="quiz">
      <div className="progress small muted">
        {idx + 1} / {queue.length} {q.retry && '· Wiederholung'}
      </div>

      {q.variant === 'meaning' && w && (
        <div className={`flash word ${answered ? (answered.ok ? 'ok' : 'bad') : ''}`}>
          <Jp w={w} big />
          <SpeakBtn text={w.kana} />
          <p className="muted small">Was bedeutet das?</p>
        </div>
      )}

      {q.variant === 'listen' && w && (
        <div className={`flash word ${answered ? (answered.ok ? 'ok' : 'bad') : ''}`}>
          {answered ? <Jp w={w} big /> : <button className="speaker" onClick={() => speak(w.kana)}>🔊</button>}
          <p className="muted small">Hör-Aufgabe: Was hörst du?</p>
        </div>
      )}

      {q.variant === 'write' && w && (
        <div className={`flash word ${answered ? (answered.ok ? 'ok' : 'bad') : ''}`}>
          <span className="de-big">{w.de}</span>
          <p className="muted small">Schreib es auf Japanisch (Kana oder Romaji)</p>
          {answered && <Jp w={w} big />}
        </div>
      )}

      {q.variant === 'kanji' && (
        <div className={`flash word ${answered ? (answered.ok ? 'ok' : 'bad') : ''}`}>
          <span className="kanji-big">{q.item.kanji}</span>
          <p className="muted small">Was bedeutet dieses Kanji?</p>
        </div>
      )}

      {choices.length > 0 && (
        <div className="choices text-choices">
          {choices.map((c) => {
            const right = q.variant === 'kanji' ? (kinfo ? meaning(kinfo) : '') : w?.de
            return (
              <button
                key={c}
                className={answered ? (c === right ? 'ok' : c === answered.picked ? 'bad' : '') : ''}
                onClick={() => finish(c === right, c)}
              >
                {c}
              </button>
            )
          })}
        </div>
      )}

      {q.variant === 'write' && w && !answered && (
        <form
          className="write"
          onSubmit={(e) => {
            e.preventDefault()
            if (input.trim()) finish(sameJa(input, w.kana) || input.trim() === w.jp)
          }}
        >
          <input
            ref={inputRef}
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="z. B. sumimasen oder すみません"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {preview && <div className="preview">{preview}</div>}
          <div className="row">
            <button type="button" onClick={() => finish(false)}>
              Weiß ich nicht
            </button>
            <button className="primary" type="submit">
              Prüfen
            </button>
          </div>
        </form>
      )}

      {answered && (
        <div className="feedback">
          {q.variant === 'write' && w && !answered.ok && input && (
            <p className="small">
              Deine Antwort: <b>{preview || input}</b>
            </p>
          )}
          {w && (
            <p className="small">
              <b>{w.jp}</b> {w.kana !== w.jp && `(${w.kana})`} <span className="muted">{kanaToRomaji(w.kana)}</span> = {w.de}
              {w.note && <span className="muted"> · {w.note}</span>}
            </p>
          )}
          {kinfo && (
            <div className="small">
              <p>
                <b>{kinfo.k}</b> = {meaning(kinfo)} · On: {kinfo.on.join('、')} · Kun: {kinfo.kun.join('、')}
              </p>
              {kinfo.ex && (
                <p>
                  Beispiel: {kinfo.ex[0]} ({kinfo.ex[1]}) = {kinfo.ex[2]}
                </p>
              )}
              {showStrokes ? <StrokeOrder kanji={kinfo.k} size={140} /> : <button onClick={() => setShowStrokes(true)}>✍️ Strichfolge zeigen</button>}
            </div>
          )}
          <button className="primary next" onClick={next}>
            Weiter →
          </button>
        </div>
      )}
    </div>
  )
}
