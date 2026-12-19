import { useEffect, useRef, useState } from 'react'
import type { Screen } from '../App'
import { errorText, tutorTurn, type TalkMode, type TutorReply, type Turn } from '../lib/ai'
import { romajiToHiragana } from '../lib/japanese'
import { speak } from '../lib/speech'
import { addTalkSeconds, addXp, dayKey, useStore } from '../lib/store'
import { SpeakBtn } from './common'

// Spracherkennung des Browsers (Chrome/Android, Safari/iOS)
type Rec = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void }
const RecCtor: (new () => Rec) | undefined =
  typeof window !== 'undefined' ? ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Rec) | undefined : undefined

interface Bubble {
  from: 'ai' | 'me'
  text?: string
  reply?: TutorReply
}

function AiBubble({ r, mode, reveal }: { r: TutorReply; mode: TalkMode; reveal: boolean }) {
  const [de, setDe] = useState(mode === 'saetze')
  const [hint, setHint] = useState(false)
  const showJp = mode === 'gespraech' || reveal
  return (
    <div className="bubble ai">
      {r.correction && <div className="correction">{r.correction}</div>}
      {mode === 'saetze' && <div className="task">Übersetze: „{r.de}“</div>}
      {showJp && (
        <>
          {mode === 'saetze' && <small className="muted">Musterlösung:</small>}
          <div className="jp-line">
            {r.jp} <SpeakBtn text={r.kana} small />
          </div>
          <div className="reading">{r.kana}</div>
        </>
      )}
      <div className="row small">
        {mode === 'gespraech' && <button onClick={() => setDe(!de)}>{de ? 'Deutsch aus' : 'Deutsch'}</button>}
        <button onClick={() => setHint(!hint)}>{hint ? 'Tipp aus' : 'Tipp'}</button>
      </div>
      {de && mode === 'gespraech' && <div className="muted small">{r.de}</div>}
      {hint && <div className="muted small">💡 {r.hint}</div>}
    </div>
  )
}

export default function Talk({ go }: { go: (s: Screen) => void }) {
  const s = useStore()
  const [mode, setMode] = useState<TalkMode>('gespraech')
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [history, setHistory] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [listening, setListening] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const rec = useRef<Rec | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const active = bubbles.length > 0
  const secToday = s.talkSeconds[dayKey()] ?? 0

  // Gesprächszeit zählen, solange ein Gespräch läuft
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => addTalkSeconds(5), 5000)
    return () => clearInterval(t)
  }, [active])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [bubbles, busy])

  if (!s.apiKey) {
    return (
      <div className="center-box">
        <p className="big">💬</p>
        <p>
          Für Gespräche mit der KI brauchst du einen eigenen API-Schlüssel von Anthropic. Er bleibt nur auf deinem Gerät.
        </p>
        <button className="primary" onClick={() => go('settings')}>
          Zu den Einstellungen
        </button>
      </div>
    )
  }

  const send = async (text: string | null, h: Turn[] = history) => {
    setBusy(true)
    setErr('')
    const userTurn: Turn | null = text ? { role: 'user', text } : null
    const base: Turn[] = h.length ? h : [{ role: 'user', text: 'Bitte fang an.' }]
    const nextHist = userTurn ? [...base, userTurn] : base
    try {
      const r = await tutorTurn(mode, nextHist, s.words)
      setHistory([...nextHist, { role: 'assistant', text: JSON.stringify(r) }])
      setBubbles((b) => [...b, { from: 'ai', reply: r }])
      if (autoSpeak && mode === 'gespraech') speak(r.kana)
      if (text) addXp(3)
    } catch (e) {
      setErr(errorText(e))
      if (userTurn) setHistory(base) // Nutzer-Nachricht nicht doppelt senden
    }
    setBusy(false)
  }

  const start = (m: TalkMode) => {
    setMode(m)
    setBubbles([])
    setHistory([])
    // Modus sofort verwenden
    setTimeout(() => sendFirst(m), 0)
  }
  const sendFirst = async (m: TalkMode) => {
    setBusy(true)
    setErr('')
    const h: Turn[] = [{ role: 'user', text: 'Bitte fang an.' }]
    try {
      const r = await tutorTurn(m, h, s.words)
      setHistory([...h, { role: 'assistant', text: JSON.stringify(r) }])
      setBubbles([{ from: 'ai', reply: r }])
      if (autoSpeak && m === 'gespraech') speak(r.kana)
    } catch (e) {
      setErr(errorText(e))
    }
    setBusy(false)
  }

  const submit = () => {
    const t = input.trim()
    if (!t || busy) return
    const shown = /^[\x20-\x7e]+$/.test(t) ? `${t}  (${romajiToHiragana(t)})` : t
    setBubbles((b) => [...b, { from: 'me', text: shown }])
    setInput('')
    send(t)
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
    r.onresult = (e) => {
      const txt = Array.from(e.results).map((x) => x[0].transcript).join('')
      setInput(txt)
    }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    rec.current = r
    setListening(true)
    r.start()
  }

  if (!active) {
    return (
      <div className="talk-start">
        <p className="muted center">
          Heute gesprochen: {Math.floor(secToday / 60)} von 5 Minuten. Die KI kennt deine {s.words.length} Wörter und baut sie ein.
        </p>
        <button className="hero" onClick={() => start('gespraech')} disabled={busy}>
          <span className="icon">🗣️</span>
          <span>
            <b>Kurzes Gespräch</b>
            <small>Die KI fragt, du antwortest – per Sprache oder Tippen</small>
          </span>
        </button>
        <button className="hero" onClick={() => start('saetze')} disabled={busy}>
          <span className="icon">✍️</span>
          <span>
            <b>Satz-Training</b>
            <small>Deutsche Sätze mit deinen Wörtern ins Japanische übersetzen</small>
          </span>
        </button>
        {busy && <p className="center muted">KI startet…</p>}
        {err && <p className="error">{err}</p>}
      </div>
    )
  }

  return (
    <div className="talk">
      <div className="talk-head small">
        <span>
          ⏱ {Math.floor(secToday / 60)}:{String(secToday % 60).padStart(2, '0')} / 5:00
          {secToday >= 300 && ' ✓ Tagesziel'}
        </span>
        <label>
          <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} /> vorlesen
        </label>
        <button onClick={() => setBubbles([])}>Beenden</button>
      </div>
      <div className="bubbles">
        {bubbles.map((b, i) =>
          b.from === 'ai' && b.reply ? (
            <AiBubble key={i} r={b.reply} mode={mode} reveal={i < bubbles.length - 1} />
          ) : (
            <div key={i} className="bubble me">
              {b.text}
            </div>
          ),
        )}
        {busy && <div className="bubble ai muted">…</div>}
        {err && <p className="error">{err}</p>}
        <div ref={endRef} />
      </div>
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
          placeholder={listening ? 'Ich höre zu…' : 'Antwort (Japanisch, Romaji oder Deutsch)'}
          autoCapitalize="off"
          autoCorrect="off"
        />
        <button className="primary" disabled={busy || !input.trim()}>
          ➤
        </button>
      </form>
    </div>
  )
}
