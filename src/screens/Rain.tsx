import { useEffect, useRef, useState } from 'react'
import { isCorrect, type Kana } from '../data/kana'
import { speak } from '../lib/speech'
import { addXp, sample, saveHighscore, unlockedKana, useStore } from '../lib/store'

interface Drop {
  id: number
  kana: Kana
  x: number // 0..1
  y: number // 0..1
  speed: number // Anteil pro Sekunde
}

export default function Rain() {
  const s = useStore()
  const [phase, setPhase] = useState<'start' | 'play' | 'over'>('start')
  const [, setTick] = useState(0)
  const [input, setInput] = useState('')
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [record, setRecord] = useState(false)
  const [missed, setMissed] = useState<Kana[]>([])
  const drops = useRef<Drop[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const scoreRef = useRef(0)
  const livesRef = useRef(3)
  const nextId = useRef(0)

  const start = () => {
    drops.current = []
    scoreRef.current = 0
    livesRef.current = 3
    setScore(0)
    setLives(3)
    setMissed([])
    setInput('')
    setRecord(false)
    setPhase('play')
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  useEffect(() => {
    if (phase !== 'play') return
    const pool = unlockedKana(s)
    let last = performance.now()
    let spawnIn = 0
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const difficulty = 1 + scoreRef.current / 15
      spawnIn -= dt
      if (spawnIn <= 0) {
        const k = sample(pool, 1)[0]
        drops.current.push({
          id: nextId.current++,
          kana: k,
          x: 0.08 + Math.random() * 0.84,
          y: 0,
          speed: 0.07 * difficulty * (0.8 + Math.random() * 0.4),
        })
        spawnIn = Math.max(0.8, 2.4 / difficulty)
      }
      for (const d of drops.current) d.y += d.speed * dt
      const fallen = drops.current.filter((d) => d.y >= 1)
      if (fallen.length) {
        drops.current = drops.current.filter((d) => d.y < 1)
        livesRef.current -= fallen.length
        setLives(livesRef.current)
        setMissed((m) => [...m, ...fallen.map((f) => f.kana)])
        if (livesRef.current <= 0) {
          setRecord(saveHighscore(`rain-${s.script}`, scoreRef.current))
          addXp(scoreRef.current * 2)
          setPhase('over')
          return
        }
      }
      setTick((t) => t + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const tryHit = (value: string, force: boolean) => {
    const v = value.trim().toLowerCase()
    if (!v) return false
    // tiefsten passenden Tropfen treffen
    const hits = drops.current.filter((d) => isCorrect(d.kana, v)).sort((a, b) => b.y - a.y)
    if (!hits.length) return false
    // Bei „n“ kurz warten, falls noch „na“, „ni“ … gemeint ist
    const ambiguous = drops.current.some((d) => d.kana.romaji.length > v.length && d.kana.romaji.startsWith(v))
    if (ambiguous && !force) return false
    const hit = hits[0]
    drops.current = drops.current.filter((d) => d.id !== hit.id)
    scoreRef.current += 1
    setScore(scoreRef.current)
    speak(hit.kana.char)
    return true
  }

  if (phase === 'start') {
    return (
      <div className="center-box">
        <p>Zeichen fallen vom Himmel. Tippe ihre Lesung (z. B. „ka“), bevor sie unten ankommen!</p>
        <p className="muted small">3 Leben · es wird immer schneller</p>
        <button className="primary" onClick={start}>
          Los geht's
        </button>
      </div>
    )
  }

  if (phase === 'over') {
    const uniq = [...new Map(missed.map((k) => [k.id, k])).values()]
    return (
      <div className="center-box">
        <p className="big">Punkte: {score}</p>
        {record && <p>🏆 Neuer Rekord!</p>}
        <p className="muted">+{score * 2} XP</p>
        {uniq.length > 0 && (
          <div>
            <p className="small">Diese Zeichen solltest du dir nochmal ansehen:</p>
            <div className="missed">
              {uniq.map((k) => (
                <span key={k.id} onClick={() => speak(k.char)}>
                  {k.char} <small>{k.romaji}</small>
                </span>
              ))}
            </div>
          </div>
        )}
        <button className="primary" onClick={start}>
          Nochmal
        </button>
      </div>
    )
  }

  return (
    <div className="rain">
      <div className="rain-head">
        <span>Punkte: {score}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>
      <div className="sky">
        {drops.current.map((d) => (
          <div key={d.id} className="drop" style={{ left: `${d.x * 100}%`, top: `${d.y * 100}%` }}>
            {d.kana.char}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (tryHit(input, true)) setInput('')
          else setInput('')
        }}
      >
        <input
          ref={inputRef}
          className="rain-input"
          value={input}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Lesung tippen…"
          onChange={(e) => {
            const v = e.target.value
            if (tryHit(v, false)) setInput('')
            else setInput(v.length > 4 ? '' : v)
          }}
        />
      </form>
    </div>
  )
}
