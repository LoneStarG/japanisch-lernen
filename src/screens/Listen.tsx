import { useEffect, useMemo, useState } from 'react'
import type { Kana } from '../data/kana'
import { canSpeak, speak } from '../lib/speech'
import { addXp, choicesFor, sample, saveHighscore, unlockedKana, useStore } from '../lib/store'

const ROUNDS = 10

export default function Listen() {
  const s = useStore()
  const pool = unlockedKana(s)
  const [game, setGame] = useState(0)
  const rounds = useMemo(
    () => Array.from({ length: ROUNDS }, () => sample(pool, 1)[0]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game, s.script],
  )
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<Kana | null>(null)
  const [score, setScore] = useState(0)
  const [record, setRecord] = useState(false)
  const card = rounds[idx]
  const choices = useMemo(() => (card ? choicesFor(card, pool) : []), [idx, game]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (card) {
      const t = setTimeout(() => speak(card.char), 300)
      return () => clearTimeout(t)
    }
  }, [idx, game]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!canSpeak()) return <p>Dein Browser kann leider keine Sprache ausgeben.</p>

  if (!card) {
    return (
      <div className="center-box">
        <p className="big">{score} / {ROUNDS}</p>
        {record && <p>🏆 Neuer Rekord!</p>}
        <button
          className="primary"
          onClick={() => {
            setGame((g) => g + 1)
            setIdx(0)
            setScore(0)
            setRecord(false)
          }}
        >
          Nochmal
        </button>
      </div>
    )
  }

  const answer = (k: Kana) => {
    if (picked) return
    setPicked(k)
    if (k.id === card.id) {
      setScore((x) => x + 1)
      addXp(4)
    }
  }
  const next = () => {
    setPicked(null)
    if (idx + 1 === ROUNDS) setRecord(saveHighscore(`listen-${s.script}`, score))
    setIdx((i) => i + 1)
  }

  return (
    <div className="quiz">
      <div className="progress small muted">
        Runde {idx + 1} / {ROUNDS} · {score} richtig
      </div>
      <button className="speaker" onClick={() => speak(card.char)}>
        🔊
      </button>
      <p className="muted center">Welches Zeichen hörst du?</p>
      <div className="choices kana-choices">
        {choices.map((c) => (
          <button
            key={c.id}
            className={picked ? (c.id === card.id ? 'ok' : c.id === picked.id ? 'bad' : '') : ''}
            onClick={() => answer(c)}
          >
            {c.char}
            {picked && <small> {c.romaji}</small>}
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
