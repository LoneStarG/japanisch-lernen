import { useMemo, useState } from 'react'
import type { Kana } from '../data/kana'
import { speak } from '../lib/speech'
import { addXp, choicesFor, dueKana, recordAnswer, shuffle, unlockedKana, useStore } from '../lib/store'

export default function Cards({ onDone }: { onDone: () => void }) {
  const s = useStore()
  const [extra, setExtra] = useState(false)
  // Warteschlange einmal beim Start festlegen
  const queue = useMemo(
    () => shuffle(extra ? unlockedKana() : dueKana()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [extra, s.script],
  )
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<Kana | null>(null)
  const [score, setScore] = useState(0)
  const [retry, setRetry] = useState<Kana[]>([])
  const pool = unlockedKana(s)

  const all = [...queue, ...retry]
  const card = all[idx]
  const choices = useMemo(() => (card ? choicesFor(card, pool) : []), [card?.id, idx]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!queue.length && !extra) {
    return (
      <div className="center-box">
        <p className="big">✓ Alles wiederholt!</p>
        <p className="muted">Die Lernkurve sagt: gerade ist nichts fällig. Du kannst trotzdem üben.</p>
        <button className="primary" onClick={() => setExtra(true)}>
          Trotzdem alle üben
        </button>
        <button onClick={onDone}>Zurück</button>
      </div>
    )
  }

  if (!card) {
    return (
      <div className="center-box">
        <p className="big">🎉 Fertig!</p>
        <p>
          {score} von {queue.length} beim ersten Versuch richtig
        </p>
        <button className="primary" onClick={onDone}>
          Zurück zur Übersicht
        </button>
      </div>
    )
  }

  const answer = (k: Kana) => {
    if (picked) return
    setPicked(k)
    speak(card.char)
    const ok = k.id === card.id
    const firstTry = idx < queue.length
    if (firstTry) recordAnswer(card, ok)
    if (ok) {
      addXp(firstTry ? 5 : 2)
      if (firstTry) setScore((x) => x + 1)
    } else {
      setRetry((r) => [...r, card]) // falsche kommen am Ende nochmal
    }
  }

  const next = () => {
    setPicked(null)
    setIdx((i) => i + 1)
  }

  return (
    <div className="quiz">
      <div className="progress small muted">
        {idx + 1} / {all.length}
      </div>
      <div className={`flash ${picked ? (picked.id === card.id ? 'ok' : 'bad') : ''}`}>{card.char}</div>
      {picked && picked.id !== card.id && (
        <p className="hint">
          Richtig ist <b>{card.romaji}</b> · 💡 {card.hint}
        </p>
      )}
      <div className="choices">
        {choices.map((c) => (
          <button
            key={c.id}
            className={picked ? (c.id === card.id ? 'ok' : c.id === picked.id ? 'bad' : '') : ''}
            onClick={() => answer(c)}
          >
            {c.romaji}
          </button>
        ))}
      </div>
      {picked && (
        <button className="primary next" onClick={next}>
          Weiter →
        </button>
      )}
    </div>
  )
}
