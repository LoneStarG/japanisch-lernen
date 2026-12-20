import { useEffect, useRef, useState } from 'react'
import { FULL_TALK, TALK_LEVELS, fill, type TalkLevel } from '../data/talk'
import { kanaToRomaji } from '../lib/dict'
import { normalizeJa, romajiToHiragana } from '../lib/japanese'
import { RecCtor, type Rec } from '../lib/listen'
import { speak } from '../lib/speech'
import { addTalkSeconds, addWord, addXp, knowsWord, markTalkDone, setProfile, useStore, type AppState } from '../lib/store'
import { Picture, SpeakBtn } from './common'
import { BILD, STUFE } from '../bilder'

export function missingWords(level: TalkLevel, s: AppState) {
  return level.words.filter((w) => !knowsWord(w.jp, w.kana, s))
}

const loose = (x: string) =>
  normalizeJa(/[a-z]/i.test(x) ? romajiToHiragana(x.toLowerCase()) : x)
    .replace(/は/g, 'わ')
    .replace(/を/g, 'お')
    .replace(/ー/g, '')

function check(input: string, need: string[][] | undefined): boolean {
  const a = loose(input)
  if (!a) return false
  if (!need) return true
  return need.every((group) => group.some((g) => a.includes(loose(g))))
}

/** Liste der Gesprächsstufen mit den Wörtern, die man dafür braucht */
export function LevelList({ onStart }: { onStart: (l: TalkLevel) => void }) {
  const s = useStore()
  const allReady = TALK_LEVELS.every((l) => missingWords(l, s).length === 0)
  return (
    <section className="panel">
      <h2>Gespräche für Anfänger</h2>
      <p className="muted small">
        Jede Stufe zeigt die Wörter, die du dafür brauchst. Lerne sie zuerst (sie kommen in deine Wiederholung), dann übst du ein
        kurzes Gespräch, das nur diese Wörter benutzt.
      </p>
      <div className="profile-row">
        <label>
          Dein Name (Katakana)
          <input value={s.myName} onChange={(e) => setProfile({ myName: e.target.value })} />
        </label>
        <label>
          Alter
          <input
            type="number"
            min={1}
            max={99}
            value={s.myAge}
            onChange={(e) => setProfile({ myAge: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
          />
        </label>
      </div>
      {TALK_LEVELS.map((l, i) => {
        const miss = missingWords(l, s)
        const done = s.talkDone.includes(l.id)
        return (
          <div className={`level-card ${done ? 'done' : ''}`} key={l.id}>
            {STUFE[l.id] && <img className="level-img" src={STUFE[l.id]} alt="" />}
            <div className="level-head">
              <b>
                {i + 1}. {l.title}
              </b>
              <span className="small muted">
                {done ? '✓ geschafft' : miss.length ? `${l.words.length - miss.length}/${l.words.length} Wörter` : 'bereit'}
              </span>
            </div>
            <div className="small muted">{l.goal}</div>
            <div className="word-chips">
              {l.words.map((w) => {
                const ok = !miss.includes(w)
                return (
                  <span key={w.jp + w.kana} className={`wchip ${ok ? 'ok' : ''}`} title={w.de}>
                    {w.kana} <small>{w.de.split(' (')[0]}</small>
                  </span>
                )
              })}
            </div>
            <div className="row">
              {miss.length > 0 && (
                <button onClick={() => miss.forEach((w) => addWord({ jp: w.jp, kana: w.kana, de: w.de, topic: 'Gespräch' }))}>
                  + {miss.length} {miss.length === 1 ? 'Wort' : 'Wörter'} lernen
                </button>
              )}
              <button className={miss.length ? '' : 'primary'} disabled={miss.length > 0} onClick={() => onStart(l)}>
                🗣️ Üben
              </button>
            </div>
          </div>
        )
      })}
      <button className="hero" disabled={!allReady} onClick={() => onStart(FULL_TALK)}>
        <span className="icon">🎌</span>
        <span>
          <b>{FULL_TALK.title}</b>
          <small>{allReady ? 'Alle Stufen am Stück' : 'Wird frei, sobald du die Wörter aller Stufen hast'}</small>
        </span>
      </button>
    </section>
  )
}

interface Line {
  from: 'ai' | 'me' | 'note'
  kana: string
  de?: string
  ok?: boolean
}

function JaLine({ kana, de }: { kana: string; de?: string }) {
  const [showDe, setShowDe] = useState(false)
  return (
    <div className="bubble ai">
      <div className="jp-line">
        {kana} <SpeakBtn text={kana} small />
      </div>
      <div className="reading">{kanaToRomaji(kana)}</div>
      {de && (
        <div className="row small">
          <button onClick={() => setShowDe(!showDe)}>{showDe ? 'Deutsch aus' : 'Deutsch'}</button>
        </div>
      )}
      {showDe && <div className="muted small">{de}</div>}
    </div>
  )
}

/** Geführtes Übungsgespräch einer Stufe – ohne KI, funktioniert offline */
export function LevelTalk({ level, onExit, autoSpeak }: { level: TalkLevel; onExit: () => void; autoSpeak: boolean }) {
  const s = useStore()
  const f = (t = '') => fill(t, s.myName, s.myAge)
  const [step, setStep] = useState(0)
  const [lines, setLines] = useState<Line[]>(() => [{ from: 'ai', kana: f(level.steps[0].ai), de: f(level.steps[0].aiDe) }])
  const [input, setInput] = useState('')
  const [help, setHelp] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [listening, setListening] = useState(false)
  const rec = useRef<Rec | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const cur = level.steps[step]
  const finished = step >= level.steps.length

  useEffect(() => {
    if (autoSpeak && cur) speak(f(cur.ai))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines, help, finished])
  useEffect(() => {
    const t = setInterval(() => addTalkSeconds(5), 5000)
    return () => clearInterval(t)
  }, [])

  const next = () => {
    const n = step + 1
    setHelp(false)
    setWrong(false)
    if (n < level.steps.length) {
      const st = level.steps[n]
      setLines((l) => [...l, { from: 'ai', kana: f(st.ai), de: f(st.aiDe) }])
    } else {
      markTalkDone(level.id)
      addXp(10)
    }
    setStep(n)
  }

  const submit = () => {
    const t = input.trim()
    if (!t || !cur) return
    const shown = /^[\x20-\x7e]+$/.test(t) ? `${t}  (${romajiToHiragana(t.toLowerCase())})` : t
    const ok = check(t, cur.need)
    setLines((l) => [...l, { from: 'me', kana: shown, ok }])
    setInput('')
    if (ok) {
      addXp(3)
      setTimeout(next, 600)
    } else {
      setWrong(true)
      setHelp(true)
    }
  }

  const mic = () => {
    if (!RecCtor) return
    if (listening) {
      rec.current?.stop()
      return
    }
    const r = new RecCtor()
    r.lang = 'ja-JP'
    r.interimResults = true
    r.onresult = (e) => setInput(Array.from(e.results).map((x) => x[0].transcript).join(''))
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    rec.current = r
    setListening(true)
    r.start()
  }

  return (
    <div className="talk">
      <div className="talk-head small">
        <span>
          <b>{level.title}</b> · {Math.min(step + 1, level.steps.length)}/{level.steps.length}
        </span>
        <button onClick={onExit}>Beenden</button>
      </div>
      <div className="bubbles">
        {lines.map((l, i) =>
          l.from === 'ai' ? (
            <JaLine key={i} kana={l.kana} de={l.de} />
          ) : (
            <div key={i} className="bubble me">
              {l.kana} {l.ok ? '✓' : '✗'}
            </div>
          ),
        )}
        {cur && (
          <div className="answer-help">
            {wrong && <div className="correction">Noch nicht ganz. So kannst du antworten – versuch es nochmal:</div>}
            {help ? (
              <div className="bubble hint">
                <div className="jp-line">
                  {f(cur.answer)} <SpeakBtn text={f(cur.answer)} small />
                </div>
                <div className="reading">{kanaToRomaji(f(cur.answer))}</div>
                <div className="muted small">{f(cur.answerDe)}</div>
              </div>
            ) : (
              <button className="small" onClick={() => setHelp(true)}>
                💡 Antwort-Hilfe
              </button>
            )}
            {wrong && (
              <button className="small" onClick={next}>
                Weiter ➜
              </button>
            )}
          </div>
        )}
        {finished && (
          <div className="center-box">
            <Picture img={BILD.geschafft} size={160} />
            <p>
              Gespräch geschafft! <b>+10 XP</b>
            </p>
            <button className="primary" onClick={onExit}>
              Zurück zu den Stufen
            </button>
          </div>
        )}
        <div ref={endRef} />
      </div>
      {!finished && (
        <form
          className="talk-input"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {RecCtor && (
            <button type="button" className={`mic ${listening ? 'on' : ''}`} onClick={mic} aria-label="Sprechen">
              🎤
            </button>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Ich höre zu…' : 'Antwort (Japanisch oder Romaji)'}
            autoCapitalize="off"
            autoCorrect="off"
          />
          <button className="primary" disabled={!input.trim()}>
            ➤
          </button>
        </form>
      )}
    </div>
  )
}
